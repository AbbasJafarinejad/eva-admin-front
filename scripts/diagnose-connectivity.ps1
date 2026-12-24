param([string]$Label = "network")

# Run once with VPN off and once with VPN on. Never sends a password.
$targets = @(
  @{ Host = "admin.meeteva.ir"; Path = "/login" },
  @{ Host = "api.meeteva.ir"; Path = "/health" },
  @{ Host = "meeteva.ir"; Path = "/" }
)

Write-Output "NETWORK $Label $(Get-Date -Format o)"
foreach ($target in $targets) {
  $hostName = $target.Host
  Write-Output "HOST $hostName"
  try {
    Resolve-DnsName -Name $hostName -ErrorAction Stop |
      Where-Object { $_.Type -in @("A", "AAAA", "CNAME") } |
      ForEach-Object { "DNS $($_.Type) $($_.IPAddress) $($_.NameHost)" }
  } catch {
    Write-Output "DNS_ERROR $($_.Exception.GetType().Name)"
  }

  $url = "https://$hostName$($target.Path)"
  $lines = & curl.exe -sS -o NUL -D - --connect-timeout 5 --max-time 15 `
    -w 'METRICS status=%{http_code} dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} first_byte=%{time_starttransfer} total=%{time_total}' $url 2>&1
  foreach ($line in $lines) {
    if ($line -match '^(HTTP/|server:|cf-ray:|METRICS|curl:)') { Write-Output $line }
  }
}
