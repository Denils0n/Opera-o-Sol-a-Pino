<?php
declare(strict_types=1);
session_start();
if (empty($_SESSION['logged_in'])) {
    $currentUri = $_SERVER['REQUEST_URI'] ?? '/suporte.php';
    if (str_starts_with($currentUri, '/') && !str_starts_with($currentUri, '//')) {
        $_SESSION['redirect_after_login'] = $currentUri;
    }
    header('Location: /login.php');
    exit;
}
header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Suporte — E.N.E.D.I.N.A.</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <main class="page">
        <section class="panel">
            <div class="panel__header">
                <span class="material-symbols-outlined" aria-hidden="true">support_agent</span>
                <h2>Área de Teste e Suporte</h2>
            </div>
            <div class="panel__body">
            <p>Ambiente de testes e suporte para atualização do portal de telemetria.</p>
            <p>Status: em atualização.</p>
            <h3>Checklist de Atualização</h3>
            <ul style="list-style:none;padding-left:0;">
                <li><input type="checkbox" checked disabled> Monitoramento de telemetria em tempo real — concluído</li>
                <li><input type="checkbox" checked disabled> Alertas de bateria crítica — concluído</li>
                <li><input type="checkbox" checked disabled> Revisão do protocolo de lockdown — concluído</li>
                <li><input type="checkbox" checked disabled> Otimização do enlace store-and-forward — concluído</li>
                <li><input type="checkbox" checked disabled> Dashboard de pacotes — concluído</li>
                <li><input type="checkbox" disabled> Integração com satélite secundário — pendente</li>
                <li><input type="checkbox" disabled> Testes de carga do transponder — pendente</li>
                <li><input type="checkbox" disabled> Documentação técnica atualizada — pendente</li>
                <li><input type="checkbox" disabled> remover o site backup. por versão antiga e não mais usada</li>
            </ul>
            </div>
        </section>
    </main>
</body>
</html>
