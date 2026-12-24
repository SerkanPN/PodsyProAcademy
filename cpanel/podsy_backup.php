<?php
/**
 * Podsy Pro — Automated PostgreSQL Backup Script
 * Place at /home/podsypro/podsy_backup.php and configure cPanel Cron.
 */

declare(strict_types=1);

$configPath = __DIR__ . '/podsy_config.php';
if (!is_file($configPath)) {
    echo "Config not found\n";
    exit(1);
}
$cfg = require $configPath;

$dbHost = $cfg['DB_HOST'] ?? 'localhost';
$dbPort = (int)($cfg['DB_PORT'] ?? 5432);
$dbName = $cfg['DB_NAME'] ?? 'podsypro_v03';
$dbUser = $cfg['DB_USER'] ?? 'podsypro_v03serkan';
$dbPass = $cfg['DB_PASS'] ?? '';
$dbSchema = $cfg['DB_SCHEMA'] ?? 'podsypro_v03serkan';

$backupDir = __DIR__ . '/backups';
if (!is_dir($backupDir)) {
    mkdir($backupDir, 0750, true);
}

$dateTag = gmdate('Y-m-d_H-i-s');
$sqlFilename = "podsy_backup_{$dbSchema}_{$dateTag}.sql";
$sqlPath = $backupDir . '/' . $sqlFilename;
$gzPath = $sqlPath . '.gz';

$env = ['PGPASSWORD' => $dbPass];
$cmd = sprintf(
    'pg_dump -h %s -p %d -U %s -n %s %s > %s',
    escapeshellarg($dbHost),
    $dbPort,
    escapeshellarg($dbUser),
    escapeshellarg($dbSchema),
    escapeshellarg($dbName),
    escapeshellarg($sqlPath)
);

$descriptors = [
    1 => ['pipe', 'w'],
    2 => ['pipe', 'w'],
];
$process = proc_open($cmd, $descriptors, $pipes, null, $env);
$stderr = '';
if (is_resource($process)) {
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $exitCode = proc_close($process);
} else {
    $exitCode = -1;
}

if ($exitCode !== 0 || !is_file($sqlPath) || filesize($sqlPath) === 0) {
    echo "Backup failed: " . trim($stderr) . "\n";
    exit(1);
}

$gzData = gzencode(file_get_contents($sqlPath), 9);
file_put_contents($gzPath, $gzData);
@unlink($sqlPath);

echo "Backup successful: {$gzPath} (" . round(filesize($gzPath) / 1024, 2) . " KB)\n";

// Cleanup backups older than 7 days
foreach (glob($backupDir . '/podsy_backup_*.sql.gz') as $file) {
    if (is_file($file) && (time() - filemtime($file) > 7 * 86400)) {
        @unlink($file);
    }
}
