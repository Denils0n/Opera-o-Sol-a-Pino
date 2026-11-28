<?php declare(strict_types=1);
$files = array_diff(scandir(__DIR__), ['.', '..', 'index.php']);
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Arquivos</title><link rel="stylesheet" href="../style.css"></head>
<body>
<main class="page">
<section class="panel">
<div class="panel__header"><h2>Arquivos Enviados</h2></div>
<div class="panel__body">
<ul>
<?php foreach ($files as $f): ?>
<li><a href="/file/<?= htmlspecialchars($f) ?>"><?= htmlspecialchars($f) ?></a></li>
<?php endforeach; ?>
</ul>
</div>
</section>
</main>
</body>
</html>
