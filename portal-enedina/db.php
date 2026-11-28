<?php
declare(strict_types=1);
$pdo = new PDO('mysql:host=localhost;dbname=enedina;charset=utf8mb4', 'admin', 'admin');
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
?>
