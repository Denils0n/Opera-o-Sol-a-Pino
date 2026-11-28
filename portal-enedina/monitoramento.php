<?php declare(strict_types=1);
$arquivo = (string) ($_GET['arquivo'] ?? 'telemetria.log');
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Monitoramento — E.N.E.D.I.N.A.</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <main class="page">
        <section class="panel">
            <div class="panel__header">
                <span class="material-symbols-outlined" aria-hidden="true">monitoring</span>
                <h2>Monitoramento de Telemetria</h2>
            </div>
            <div class="panel__body">
                <pre><?php echo htmlspecialchars((string) file_get_contents($arquivo)); ?></pre>
            </div>
        </section>
    </main>
</body>
</html>
