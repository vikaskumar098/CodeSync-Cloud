$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$sandboxes = Join-Path $root "sandboxes"

$images = @(
  @{ Name = "codesync-sandbox-node-ts:latest"; Dir = "node-ts" },
  @{ Name = "codesync-sandbox-python:latest";  Dir = "python"  },
  @{ Name = "codesync-sandbox-java:latest";    Dir = "java"    },
  @{ Name = "codesync-sandbox-c-cpp:latest";   Dir = "c-cpp"   },
  @{ Name = "codesync-sandbox-go:latest";      Dir = "go"      }
)

Write-Host "Checking Docker Engine..."
docker info | Out-Null

foreach ($img in $images) {
  $dir = Join-Path $sandboxes $img.Dir
  Copy-Item (Join-Path $sandboxes "run.sh") (Join-Path $dir "run.sh") -Force
  try {
    Write-Host "Building $($img.Name)..."
    docker build -t $img.Name $dir
    if ($LASTEXITCODE -ne 0) {
      throw "Docker build failed for $($img.Name)"
    }
  } finally {
    Remove-Item (Join-Path $dir "run.sh") -Force -ErrorAction SilentlyContinue
  }
}

Write-Host "All 5 CodeSync sandbox images built successfully!"
