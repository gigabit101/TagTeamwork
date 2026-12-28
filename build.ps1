# Package only the explicit runtime allowlist; never include local saves,
# downloaded game files, fixture scripts or credentials.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = $PSScriptRoot
$manifest = Get-Content -Raw -LiteralPath (Join-Path $root "mod.json") | ConvertFrom-Json
if ($manifest.version -notmatch '^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$') {
    throw "Invalid mod version"
}
$files = @(
    "mod.json",
    "README.md",
    "relics.json",
    "run.json",
    "weights.json",
    "code/main.js",
    "code/python/hooks.py",
    "rules/teamwork.py",
    "relics/tag_teamwork_backline_support.lua",
    "relics/tag_teamwork_battle_buddies.lua",
    "relics/tag_teamwork_combined_strength.lua",
    "relics/tag_teamwork_coordinated_assault.lua",
    "relics/tag_teamwork_counterplay.lua",
    "relics/tag_teamwork_covering_fire.lua",
    "relics/tag_teamwork_crossfire.lua",
    "relics/tag_teamwork_double_trouble.lua",
    "relics/tag_teamwork_duelist_synergy.lua",
    "relics/tag_teamwork_emergency_supplies.lua",
    "relics/tag_teamwork_guardian_pact.lua",
    "relics/tag_teamwork_helping_hand.lua",
    "relics/tag_teamwork_master_strategists.lua",
    "relics/tag_teamwork_never_alone.lua",
    "relics/tag_teamwork_payback.lua",
    "relics/tag_teamwork_perfect_handoff.lua",
    "relics/tag_teamwork_perfect_partnership.lua",
    "relics/tag_teamwork_second_chance.lua",
    "relics/tag_teamwork_setup_artist.lua",
    "relics/tag_teamwork_shared_arsenal.lua",
    "relics/tag_teamwork_tag_momentum.lua",
    "relics/tag_teamwork_tag_tactician.lua",
    "relics/tag_teamwork_unbreakable_bond.lua"
)
foreach ($name in $files) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $name) -PathType Leaf)) {
        throw "Missing package file: $name"
    }
}
$dist = Join-Path $root "dist"
New-Item -Path $dist -ItemType Directory -Force | Out-Null
$output = Join-Path $dist ("TagTeamwork-" + $manifest.version + ".zip")
$temporary = $output + "." + [Guid]::NewGuid().ToString("N") + ".tmp"
$archive = [System.IO.Compression.ZipFile]::Open($temporary, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($name in $files) {
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $archive, (Join-Path $root $name), $name,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
} finally {
    $archive.Dispose()
}
Move-Item -LiteralPath $temporary -Destination $output -Force
Write-Host "Created $output"
