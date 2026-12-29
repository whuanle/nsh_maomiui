#Requires -Version 7.2
# Exercise the workbench through Windows UI Automation. Only the test driver
# launched here can supply a window. NSH independently checks the final state.
using namespace System.Windows.Automation
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Requires an interactive Windows session.' }
Add-Type -AssemblyName UIAutomationClient

function Find-WorkbenchControl([string]$Id) {
    $matchesById = $window.FindAll([TreeScope]::Descendants,
        [PropertyCondition]::new([AutomationElement]::AutomationIdProperty, $Id))
    if ($matchesById.Count -gt 1) { throw "Ambiguous automation id $Id" }
    if ($matchesById.Count -eq 1) {
        $node = $matchesById[0]
        if ($node.Current.IsEnabled -and !$node.Current.IsOffscreen) { return $node }
    }
}

function Wait-WorkbenchState([string]$Description, [scriptblock]$Probe) {
    $timeout = [Diagnostics.Stopwatch]::StartNew()
    while (!$runner.HasExited -and $timeout.Elapsed.TotalSeconds -lt 15) {
        $value = & $Probe
        if ($value) { return $value }
        Start-Sleep -Milliseconds 100
    }
    throw "Did not observe $Description"
}

$runner = [Diagnostics.Process]::new()
$runner.StartInfo = [Diagnostics.ProcessStartInfo]@{
    FileName = (Get-Command nsh -CommandType Application).Source
    Arguments = 'test App.tsx --target windows'
    WorkingDirectory = Split-Path -Parent $PSScriptRoot
    UseShellExecute = $false
    CreateNoWindow = $true
    RedirectStandardInput = $true
    RedirectStandardError = $true
    StandardInputEncoding = [Text.UTF8Encoding]::new($false)
    StandardErrorEncoding = [Text.Encoding]::UTF8
}
$started = $false
try {
    $started = $runner.Start()
    $runner.StandardInput.WriteLine(@'
await app.setViewport(1280, 800);
await app.waitFor("id:nav-orders");
await app.waitFor("1–1 / 1", {timeout: 30000});
if (app.value("id:orders-search") !== "ORD-2026-1039" ||
    !app.shows("role:cell[ORD-2026-1039]") || !app.accessibility("id:nav-orders")?.selected) {
  throw new Error("UIA did not update the workbench");
}
console.log("NSH_ORDER_VERIFIED");
await app.waitFor("id:overview-page", {timeout: 20000});
'@)
    $runner.StandardInput.Close()
    $window = Wait-WorkbenchState 'the new NSH host' {
        $hostProcess = Get-Process -Name nsh-windows-host -ErrorAction SilentlyContinue |
            Where-Object { $_.Parent.Id -eq $runner.Id -and $_.MainWindowHandle -ne 0 } |
            Select-Object -First 1
        if ($hostProcess) { [AutomationElement]::FromHandle($hostProcess.MainWindowHandle) }
    }
    $orders = Wait-WorkbenchState 'Orders tab' { Find-WorkbenchControl 'nav-orders' }
    $orders.GetCurrentPattern([SelectionItemPattern]::Pattern).Select()
    $search = Wait-WorkbenchState 'order search box' { Find-WorkbenchControl 'orders-search' }
    $reader = Join-Path $PSScriptRoot 'read-window.ps1'
    $ownerId = $window.Current.ProcessId
    $null = Wait-WorkbenchState 'keyed cells' { Find-WorkbenchControl 'maomi-cell:orders-data-table:ORD-2026-1039:status' }
    foreach ($record in @(@('ORD-2026-1039','已取消'), @('ORD-2026-1042','处理中'))) {
        $sample = & $reader -ProcessId $ownerId -AutomationId orders-data-table -RowKey $record[0] -Columns id,status -IncludeNames | ConvertFrom-Json
        $number = ($sample.cells | Where-Object column -eq id).name
        $status = ($sample.cells | Where-Object column -eq status).name
        if ($number -ne $record[0] -or $status -ne $record[1]) { throw 'Mismatched frozen column' }
    }
    $sort = Find-WorkbenchControl 'sort:id'
    if ($sort.Current.Name -ne '按订单升序排列') { throw 'Unnamed sort action' }
    $trigger = Find-WorkbenchControl 'orders-status-filter:value'
    if (!$trigger -or [TreeWalker]::ControlViewWalker.GetParent($trigger).Current.ControlType -ne [ControlType]::ComboBox) {
        throw 'No stable anchor within the status combobox'
    }
    $search.GetCurrentPattern([ValuePattern]::Pattern).SetValue('ORD-2026-1039')
    # Do not navigate away until both observers have checked the same page.
    do {
        $line = $runner.StandardError.ReadLineAsync().WaitAsync([TimeSpan]::FromSeconds(15)).GetAwaiter().GetResult()
        if ($null -eq $line) { throw 'NSH stopped before confirming the order' }
        Write-Verbose $line
    } until ($line -eq 'NSH_ORDER_VERIFIED')
    $tail = $runner.StandardError.ReadToEndAsync()
    $tab = & $reader -ProcessId $ownerId -AutomationId nav-orders -MaxNodes 1 | ConvertFrom-Json
    if (!$tab.nodes[0].selected -or $tab.nodes[0].PSObject.Properties['name']) {
        throw 'Expected a selected Orders tab with names omitted'
    }
    $grid = & $reader -ProcessId $ownerId -AutomationId orders-data-table -IncludeNames | ConvertFrom-Json
    $names = @($grid.nodes | Where-Object type -eq Text | Select-Object -ExpandProperty name)
    $ids = @($names -match '^ORD-')
    if ($grid.truncated -or $ids.Count -ne 1 -or $ids[0] -ne 'ORD-2026-1039' -or $names -notcontains '已取消') {
        throw 'Expected exactly one matching cancelled order in the UIA snapshot'
    }
    $overview = Wait-WorkbenchState 'Overview tab' { Find-WorkbenchControl 'nav-overview' }
    $overview.GetCurrentPattern([SelectionItemPattern]::Pattern).Select()
    if (!$runner.WaitForExit(25000)) { throw 'NSH verification timed out' }
    if ($runner.ExitCode) { throw $tail.Result }
    Write-Host 'Windows UIA passed: nav-orders -> orders-search -> ORD-2026-1039 (已取消) -> nav-overview'
} finally {
    if ($started -and !$runner.HasExited) {
        $runner.Kill($true)
        [void]$runner.WaitForExit(5000)
    }
    $runner.Dispose()
}
