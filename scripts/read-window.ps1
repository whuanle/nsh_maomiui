#Requires -Version 7.0
# Read a single process's main window. No actions, screenshots or input values.
using namespace System.Windows.Automation
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateRange(1, 2147483647)][int]$ProcessId,
    [string]$AutomationId,
    [string]$RowKey,
    [string[]]$Columns,
    [ValidateRange(1, 2000)][int]$MaxNodes = 200,
    [switch]$IncludeNames
)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Requires Windows UI Automation.' }
Add-Type -AssemblyName UIAutomationClient
$handle = (Get-Process -Id $ProcessId).MainWindowHandle
if (!$handle) { throw 'The process has no main window.' }
$root = [AutomationElement]::FromHandle($handle)
if ($root.Current.ProcessId -ne $ProcessId) { throw 'Window owner changed.' }
if ($AutomationId) {
    $found = $root.FindAll([TreeScope]::Subtree,
        [PropertyCondition]::new([AutomationElement]::AutomationIdProperty, $AutomationId))
    if ($found.Count -ne 1) { throw "Expected one match, got $($found.Count) for $AutomationId" }
    $root = $found[0]
}
$walker = [TreeWalker]::ControlViewWalker
if ($PSBoundParameters.ContainsKey('RowKey') -or $PSBoundParameters.ContainsKey('Columns')) {
    if (!$AutomationId.Trim() -or !$RowKey.Trim() -or !$Columns.Count -or $Columns.Count -gt $MaxNodes) {
        throw 'Request a unique grid (-AutomationId), a nonempty -RowKey and one or more -Columns within MaxNodes.'
    }
    # Match native cell identities in one scoped query. No joins on text or
    # sibling indexes, even if a fixed column is in another UIA subtree.
    $expected = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
    $conditions = foreach ($column in $Columns) {
        if (!$column.Trim()) { throw 'Empty column key' }
        $id = 'maomi-cell:' + ((@($AutomationId, $RowKey, $column) | ForEach-Object {
            [Uri]::EscapeDataString($_)
        }) -join ':')
        $expected.Add($id, $column)
        [PropertyCondition]::new([AutomationElement]::AutomationIdProperty, $id)
    }
    $condition = if ($expected.Count -eq 1) { $conditions } else { [OrCondition]::new([Condition[]]$conditions) }
    $cells = @($root.FindAll([TreeScope]::Descendants, $condition) | ForEach-Object {
        $current = $_.Current
        $id = $current.AutomationId
        if (!$expected.ContainsKey($id)) { throw 'Ambiguous or recycled cell' }
        if ($current.ProcessId -ne $ProcessId -or $current.IsOffscreen -or $current.IsPassword) {
            throw 'Cell is unavailable'
        }
        $cell = [ordered]@{column = $expected[$id]; id = $id}
        if ($IncludeNames) { $cell.name = $current.Name }
        if ($_.Current.AutomationId -cne $id) { throw 'Cell binding changed during read' }
        [void]$expected.Remove($id)
        $cell
    })
    if ($expected.Count) { throw 'Requested cells are missing or not realized' }
    [ordered]@{ processId = $ProcessId; window = $handle.ToInt64(); grid = $AutomationId
        rowKey = $RowKey; cells = $cells } | ConvertTo-Json -Depth 4 -Compress
    return
}
$nodes = [Collections.Generic.List[object]]::new()
$snapshot = [ordered]@{ processId = $ProcessId; window = $handle.ToInt64(); truncated = $false; nodes = $nodes }

function Read-WindowNode($Element, $ParentIndex) {
    if ($nodes.Count -ge $MaxNodes) { $snapshot.truncated = $true; return }
    $current = $Element.Current
    if ($current.ProcessId -ne $ProcessId) { return }
    $bounds = $current.BoundingRectangle
    $row = [ordered]@{
        index = $nodes.Count
        parent = $ParentIndex
        id = $current.AutomationId
        type = $current.ControlType.ProgrammaticName.Substring('ControlType.'.Length)
        enabled = $current.IsEnabled
        offscreen = $current.IsOffscreen
        focused = $current.HasKeyboardFocus
        patterns = @($Element.GetSupportedPatterns() | ForEach-Object {
            $_.ProgrammaticName -replace 'PatternIdentifiers\.Pattern$', ''
        })
    }
    if (!$bounds.IsEmpty) { $row.screenBounds = @($bounds.X, $bounds.Y, $bounds.Width, $bounds.Height) }
    if ($IncludeNames -and !$current.IsPassword) { $row.name = $current.Name }
    if ($row.patterns -contains 'SelectionItem') {
        $row.selected = $Element.GetCurrentPattern([SelectionItemPattern]::Pattern).Current.IsSelected
    }
    if ($row.patterns -contains 'Toggle') {
        $row.toggle = $Element.GetCurrentPattern([TogglePattern]::Pattern).Current.ToggleState.ToString()
    }
    if ($row.patterns -contains 'ExpandCollapse') {
        $row.expansion = $Element.GetCurrentPattern([ExpandCollapsePattern]::Pattern).Current.ExpandCollapseState.ToString()
    }
    $nodes.Add($row)
    if ($current.IsPassword) { return }
    $child = $walker.GetFirstChild($Element)
    while ($child) {
        Read-WindowNode $child $row.index
        if ($snapshot.truncated) { return }
        $child = $walker.GetNextSibling($child)
    }
}
Read-WindowNode $root $null
$snapshot | ConvertTo-Json -Depth 5 -Compress
