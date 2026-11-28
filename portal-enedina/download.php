<?php declare(strict_types=1); session_start();
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
$f = basename((string)($_GET['f'] ?? ''));
$path = 'file/' . $f;
if (!is_file($path)) { http_response_code(404); exit; }
header('Content-Type: application/octet-stream');
header('Content-Disposition: attachment; filename="'.$f.'"');
readfile($path);
