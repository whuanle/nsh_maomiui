# The keys are the only extension directories included in a release.
@{
    'chat'        = @{
        features = @(); legacy = $false; link = 'chat-send|chat-timeline'; check = 'id:chat-send'
        files = @('composer-view.tsx','composer.ts','ai/ag-ui.ts','ai/core.ts','ai/moai.ts','ai/models.ts','ai/transport.ts','ai/wire.ts')
    }
    'designs'     = @{
        features = @(); legacy = $false; link = 'designs\.(LikeButton|FavoriteButton|CopyButton|Loader|ProgressRing|TypingIndicator|MotionView|GlassSurface)'
        check = @('id:like','id:loader','id:glass-demo','id:motion-demo','id:tools-search')
        files = @('actions.tsx','behavior.ts','design.tsx','indicators.tsx','spin.tsx',
                  'transitions/index.ts','transitions/shared.ts','transitions/transitions.tsx','transitions/view.tsx',
                  'collections/glass/surface.tsx','collections/glass/dock.tsx','collections/glass/controls.tsx','collections/glass/kit.tsx',
                  'collections/desktop/transfer.ts','collections/desktop/actions.tsx',
                  'collections/desktop/channel.ts','collections/desktop/connection.tsx',
                  'collections/desktop/motion.tsx','collections/desktop/reactions.tsx',
                  'collections/desktop/readings.tsx','collections/desktop/fields.tsx',
                  'collections/desktop/navigation.tsx','collections/desktop/social.tsx',
                  'collections/desktop/skeletons.tsx',
                  'collections/glass/material.tsx','collections/glass/panels.tsx')
    }
    # Design kits may declare unquoted component style keys. Match runtime
    # imports and component references, excluding class record keys and the plot.Editor style.
    'editor'      = @{ files = @('document.ts','commands.ts','toolbar.tsx','toolbar-layout.ts'); features = @('editor'); link = '\b((?<!plot\.)Editor|DiffView)\b(?!\s*:\s*\{\s*class\s*:)'; check = @('id:editor','id:diff','id:source-tools-todo') }
    'plot'        = @{ files = @('marks.tsx','charts.tsx','series.ts','analysis.ts','professional.tsx',
        'frame.tsx','statistics.ts','cartesian.tsx','polar.tsx','layouts.ts','hierarchy.tsx','graphLayout.ts','graphs.tsx','geography.tsx',
        'indexed.ts','timeSeries.tsx','config.ts','editor.tsx'); features = @('plot');         link = 'nsh/base/plot';         check = @('id:chart') }
    # Match the native element factory. File type labels also contain the word Video.
    'video'       = @{ files = @('media.ts','overlays.tsx'); features = @('media');        link = '\(\s*["`'']video["`'']\s*\)'; check = @('Clip loaded'); headless = @('id:clip') }
    'shader'      = @{ features = @('shader');       link = '\b(Shader|shader|shadersAvailable)\b'; check = @('label:Blue to green gradient'); web = @('id:gradient-canvas'); headless = @('id:shader') }
    'webview'     = @{ files = @('controller.ts'); features = @('webview'); link = '\b(WebView|webview)\b(?!\s*:\s*\{\s*class\s*:)'; check = @('Preview loaded'); headless = @('id:page') }
    'terminal'    = @{ files = @('session.ts','pane.ts','colors.ts'); features = @('term');         link = '\bTerminal\b(?!\s*:\s*\{\s*class\s*:)';          check = @('id:log') }
}
