# Resume only products whose metadata matches the source SHA.
[CmdletBinding()]
param([ValidateSet('study','photos','models','verify')][string]$Stage)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Push-Location $repo
try {
    $b=(Resolve-Path '.cache/spatial/photoreal/tools/blender-4.5.9-windows-x64/blender.exe').Path
    $work='.cache/spatial/archviz-c182217/interior'
    $source="$work/A0302.blend"
    $evidence='docs/architectural-excellence/evidence/interior'
    $sha=(Get-FileHash -LiteralPath $source).Hash.ToLowerInvariant()
    [void](New-Item -ItemType Directory -Force $evidence)
    $blenderArgs=@('-b','-t','3','--python-exit-code','1','-P')
    function RunJob([string]$label,[string]$exe,[string[]]$argv) {
        Add-Content "$work/$Stage.progress" "$(Get-Date -Format o) $label"
        & $exe @argv *> "$work/step-$label.log"
        if ($LASTEXITCODE -ne 0){throw "Stage $label failed, see $work/step-$label.log"}
    }
    function IsCurrent([string]$record) {
        if (!(Test-Path -LiteralPath $record)){return $false}
        return (Get-Content -LiteralPath $record -Raw | ConvertFrom-Json).sourceSha256 -eq $sha
    }
    if ($Stage -eq 'study') {
        $views=@('bedroom-1','bath-1','bath-2') | Where-Object {!(IsCurrent "$work/study-production/A0302-$_.render.json")}
        if ($views){RunJob 'study-production' $b ($blenderArgs+@('design/spatial/render-apartment-plates.py','--','--source',$source,'--output',"$work/study-production",'--width','800','--samples','24','--reuse-scene')+@($views))}
    }
    if ($Stage -eq 'photos') {
        if (!(IsCurrent "$evidence/restore-A0302.json")) { RunJob 'pack' $b ($blenderArgs+@('design/spatial/verify-source-recovery.py','--','A0302','--source',$source,'--archive-dir',"$work/sources",'--evidence-dir',$evidence)) }
        $views=@('living','reading-chair','kitchen','bedroom-1','bedroom-2','bath-1','bath-2','bath-material','linen-detail','evening-bedroom') | Where-Object {!(IsCurrent "$work/plates/A0302-$_.render.json")}
        if ($views){RunJob 'plates' $b ($blenderArgs+@('design/spatial/render-apartment-plates.py','--','--source',$source,'--premium-cameras','--chambre-cameras','--reuse-scene')+@($views))}
        if (!(IsCurrent "$work/A0302-dollhouse.render.json")) {RunJob 'dollhouse' $b ($blenderArgs+@('design/spatial/render-saved-view.py','--',$source))}
        $stations=@('living','kitchen','bedroom-1','bedroom-2','bath-1','bath-2','hall','balcony')
        $rooms=$stations | Where-Object {!(IsCurrent "$work/tour/$_.json")}
        if ($rooms) {RunJob 'tour' $b ($blenderArgs+@('design/spatial/render-room-tour.py','--','--source',$source,'--width','2048','--samples','64','--reuse-scene')+@($rooms))}
        $high=@('living','bedroom-1') | Where-Object {!(IsCurrent "$work/tour-4k/$_.json")}
        if ($high) {RunJob 'detail-tour' $b ($blenderArgs+@('design/spatial/render-room-tour.py','--','--source',$source,'--output',"$work/tour-4k",'--width','4096','--samples','64','--reuse-scene')+@($high))}
        RunJob 'publish-web-photos' 'python' @('design/spatial/publish-room-tour.py','--source-dir',$work,'--evidence-dir',$evidence,'--editorial')
        RunJob 'publish-detail' 'python' @('design/spatial/publish-premium-apartment.py','panoramas','--source-dir',$work,'--evidence-dir',$evidence,'--previous-plates','.cache/spatial/premium-93329f9/interior','--previous-label','c182217','--current-label','Chambre et Bain')
    }
    if ($Stage -eq 'models') {
        $output="$work/delivery"
        [void](New-Item -ItemType Directory -Force $output)
        if (!(IsCurrent "$evidence/restore-A0302.json")) {RunJob 'pack' $b ($blenderArgs+@('design/spatial/verify-source-recovery.py','--','A0302','--source',$source,'--archive-dir',"$work/sources",'--evidence-dir',$evidence))}
        if (!(Test-Path "$work/web-raw/A0302.stats.json") -or (Get-Item "$work/web-raw/A0302.stats.json").LastWriteTime -lt (Get-Item $source).LastWriteTime){RunJob 'export' $b ($blenderArgs+@('design/spatial/export-web.py','--','A0302',$source))}
        Copy-Item 'apps/web/public/spatial-flagships/production-report.json' "$output/production-report.json"
        RunJob 'optimize' 'node' @('design/spatial/optimize-web.mjs','--scene=A0302','--models-only',"--source-dir=$work","--output-dir=$output")
        RunJob 'light' 'node' @('design/spatial/lightweight.mjs','A0302',$work,$output,'0.24')
        foreach ($name in 'A0302','A0302-balanced','A0302-light') {RunJob "$name-check" 'node' @('design/spatial/verify-web.mjs',"$output/$name.glb")}
        if ((Get-Item "$output/A0302-light.glb").Length -gt 5000000){throw 'Measured Light variant exceeds 5 MB; review optimization before publishing'}
        RunJob 'publish-models' 'python' @('design/spatial/publish-premium-apartment.py','models','--source-dir',$work,'--evidence-dir',$evidence)
        RunJob 'validate-web' 'node' @('design/spatial/verify-web.mjs')
    }
    if ($Stage -eq 'verify') {
        RunJob 'audit' 'python' @('design/spatial/audit-premium-apartment.py','--source-dir',$work,'--evidence-dir',$evidence)
    }
    Add-Content "$work/$Stage.progress" "$(Get-Date -Format o) COMPLETE"
}
finally {Pop-Location}
