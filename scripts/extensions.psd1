# The keys are the only extension directories included in a release.
@{
    'editor'      = @{ features = @('editor');       link = '\b(Editor|DiffView)\b'; check = @('id:editor','id:diff') }
    'text-view'   = @{ features = @();               link = '\bTextView\b';          check = @('Extension document') }
    'rich-editor' = @{ features = @('rich-editor');  link = '\bRichEditor\b';        check = @('Extension note') }
    'emoji'       = @{ features = @('emoji-picker'); link = '\bEmojiPicker\b';       check = @('Recent 🐱') }
    'plot'        = @{ features = @('plot');         link = 'nsh/base/plot';         check = @('id:chart') }
    # Match the native element factory. File type labels also contain the word Video.
    'video'       = @{ features = @('media');        link = '\(\s*["`'']video["`'']\s*\)'; check = @('Clip loaded'); headless = @('id:clip') }
    'shader'      = @{ features = @('shader');       link = '\b(Shader|shader|shadersAvailable)\b'; check = @('label:Blue to green gradient'); web = @('id:gradient-canvas'); headless = @('id:shader') }
    'webview'     = @{ features = @('webview');      link = '\b(WebView|webview)\b'; check = @('Preview loaded'); headless = @('id:page') }
    'terminal'    = @{ features = @('term');         link = '\bTerminal\b';          check = @('id:log') }
}
