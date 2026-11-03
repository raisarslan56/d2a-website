$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath '.\app\work\[slug]\page.tsx')) {
    throw 'Open the D2A_VSCode_Source folder in your terminal before running this patch.'
}

$slugs = @('heart-disease', 'iris-explorer', 'drug-review-insights')
foreach ($slug in $slugs) {
    $folder = Join-Path '.\app\work' $slug
    $file = Join-Path $folder 'page.tsx'
    if (Test-Path -LiteralPath $file) {
        Write-Host "Already present: $file"
        continue
    }
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $code = @"
import ProjectDetailPage from '../[slug]/page';

export default function ProjectPage() {
  return <ProjectDetailPage params={Promise.resolve({ slug: '$slug' })} />;
}
"@
    [System.IO.File]::WriteAllText((Join-Path (Get-Location).Path $file), $code, [System.Text.UTF8Encoding]::new($false))
    Write-Host "Created $file"
}
Write-Host 'Start the website again and test the three project cards.'
