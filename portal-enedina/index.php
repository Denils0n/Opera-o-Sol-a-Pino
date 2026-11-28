<?php
/**
 * Portal E.N.E.D.I.N.A. — MVP
 * Estação Nodal de Engenharia, Dados e Integração Nacional Aeroespacial
 *
 * Hub Store-and-Forward bidirecional entre a Estação Experimental Jurema
 * e a Base Operacional Central.
 *
 * MVP limpo: PHP puro, sessão em memória, sem banco de dados,
 * sem upload de arquivos, sem JavaScript customizado.
 */

declare(strict_types=1);

header('Content-Type: text/html; charset=utf-8');

// ---------------------------------------------------------------------------
// Sessão
// ---------------------------------------------------------------------------
session_start();
$uploadMsg = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['arquivo'])) {
    $f = $_FILES['arquivo'];
    $dest = '../file/' . basename($f['name']);
    $ok = move_uploaded_file($f['tmp_name'], $dest);
    echo '<pre>DEBUG: '; var_dump($f); echo 'dest=' . $dest . ' ok=' . var_export($ok,true) . '</pre>';
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

if (!isset($_SESSION['packets']) || !is_array($_SESSION['packets'])) {
    $_SESSION['packets'] = [];
}

// ---------------------------------------------------------------------------
// Constantes de domínio
// ---------------------------------------------------------------------------
const ROUTE_JUREMA_TO_BASE = 'Jurema -> Base Operacional';
const ROUTE_BASE_TO_JUREMA = 'Base Operacional -> Jurema';

/** Whitelist estrita das direções de rota permitidas. */
const ALLOWED_ROUTES = [
    ROUTE_JUREMA_TO_BASE,
    ROUTE_BASE_TO_JUREMA,
];

const STATUS_QUEUED = 'Enfileirado';

// ---------------------------------------------------------------------------
// Funções auxiliares
// ---------------------------------------------------------------------------

/**
 * Escapa uma string para saída HTML segura.
 */
function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Normaliza o identificador de um pesquisador.
 * Aceita letras, números, espaços, ponto, hífen e sublinhado.
 */
function normalize_researcher_id(string $raw): string
{
    $trimmed = trim($raw);
    $filtered = filter_var($trimmed, FILTER_UNSAFE_RAW, FILTER_FLAG_STRIP_LOW);
    $filtered = preg_replace('/[^A-Za-z0-9 ._\-]/u', '', (string) $filtered) ?? '';

    return trim($filtered);
}

/**
 * Normaliza o payload/resumo de um pacote, limitando caracteres de controle.
 */
function normalize_payload(string $raw): string
{
    $trimmed = trim($raw);
    $filtered = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $trimmed) ?? '';

    return trim($filtered);
}

/**
 * Divide uma direção de rota em origem e destino.
 */
function split_route(string $route): array
{
    if ($route === ROUTE_BASE_TO_JUREMA) {
        return ['Base Operacional', 'Jurema'];
    }

    return ['Jurema', 'Base Operacional'];
}

// ---------------------------------------------------------------------------
// Tratamento do POST (envio de pacote)
// ---------------------------------------------------------------------------
$flash = null;        // ['type' => 'success'|'error', 'message' => string]
$formError = null;    // mensagem de erro amigável para o formulário

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $submittedToken = (string) ($_POST['csrf_token'] ?? '');

    if (!hash_equals($_SESSION['csrf_token'], $submittedToken)) {
        $flash = [
            'type' => 'error',
            'message' => 'Token de segurança inválido. Recarregue a página e tente novamente.',
        ];
    } else {
        $researcherInput = (string) ($_POST['researcher_id'] ?? '');
        $routeInput      = (string) ($_POST['route'] ?? '');
        $payloadInput    = (string) ($_POST['payload'] ?? '');

        $researcherId = normalize_researcher_id($researcherInput);
        $payload      = normalize_payload($payloadInput);

        if ($researcherId === '') {
            $formError = 'Informe a identificação do pesquisador.';
        } elseif (!in_array($routeInput, ALLOWED_ROUTES, true)) {
            $formError = 'Direção de rota inválida.';
        } elseif ($payload === '') {
            $formError = 'Descreva o resumo/payload do pacote.';
        } else {
            [$origin, $destination] = split_route($routeInput);

            $_SESSION['packets'][] = [
                'timestamp'   => gmdate('Y-m-d H:i:s'),
                'origin'      => $origin,
                'destination' => $destination,
                'researcher'  => $researcherId,
                'cargo_type'  => 'Dados Científicos',
                'payload'     => $payload,
                'status'      => STATUS_QUEUED,
            ];

            // Mantém apenas os últimos 50 pacotes em sessão.
            if (count($_SESSION['packets']) > 50) {
                $_SESSION['packets'] = array_slice($_SESSION['packets'], -50);
            }

            // Rotaciona o token CSRF após uso bem-sucedido.
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

            $flash = [
                'type' => 'success',
                'message' => 'Pacote enfileirado com sucesso. Aguardando janela de transmissão.',
            ];
        }
    }
}

$packets = array_reverse($_SESSION['packets']); // mais recentes primeiro
$csrfToken = $_SESSION['csrf_token'];

// Preserva valores do formulário em caso de erro de validação.
$prefill = [
    'researcher_id' => '',
    'route'         => ROUTE_JUREMA_TO_BASE,
    'payload'       => '',
];
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $formError !== null) {
    $prefill['researcher_id'] = normalize_researcher_id((string) ($_POST['researcher_id'] ?? ''));
    $prefill['route']         = in_array(($_POST['route'] ?? ''), ALLOWED_ROUTES, true)
        ? (string) $_POST['route']
        : ROUTE_JUREMA_TO_BASE;
    $prefill['payload']       = normalize_payload((string) ($_POST['payload'] ?? ''));
}

// Dados de telemetria fixos do MVP (decorativos / narrativos).
$metrics = [
    [
        'icon'  => 'satellite_alt',
        'label' => 'Altitude Orbital (LEO)',
        'value' => '547 km',
        'meta'  => 'Órbita baixa · inclinação 53,0°',
        'tone'  => '',
    ],
    [
        'icon'  => 'battery_alert',
        'label' => 'Bateria do Satélite',
        'value' => '38%',
        'meta'  => 'Carga crítica · modo economia',
        'tone'  => 'alert',
    ],
    [
        'icon'  => 'cell_tower',
        'label' => 'Transponder Principal',
        'value' => 'DEGRADADO',
        'meta'  => 'Danos por micrometeoroides',
        'tone'  => 'danger',
    ],
];
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>E.N.E.D.I.N.A. — Portal de Telemetria</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <header class="app-bar">
        <div class="app-bar__inner">
            <div class="app-bar__logo" aria-hidden="true">
                <span class="material-symbols-outlined">satellite_alt</span>
            </div>
            <div class="app-bar__titles">
                <span class="app-bar__title">E.N.E.D.I.N.A.</span>
                <span class="app-bar__subtitle">Estação Nodal de Engenharia, Dados e Integração Nacional Aeroespacial</span>
            </div>
            <div class="app-bar__status">
                <a href="monitoramento.php?arquivo=telemetria.log" class="btn">Monitoramento</a>
                <span class="chip chip--danger">
                    <span class="material-symbols-outlined" style="font-size:18px">lock</span>
                    Lockdown Nível 4
                </span>
                <span class="chip chip--amber">
                    <span class="material-symbols-outlined" style="font-size:18px">key</span>
                    Quórum 0/3
                </span>
            </div>
        </div>
    </header>

    <main class="page">
        <section class="hero">
            <p class="hero__eyebrow">Operação Sol a Pino · Hub Store-and-Forward</p>
            <h1 class="hero__title">Painel de Telemetria Orbital</h1>
            <p class="hero__text">
                Enlace bidirecional entre a Estação Experimental Jurema e a Base Operacional Central.
                Devido ao incidente com micrometeoroides, o transponder opera em capacidade reduzida
                e o protocolo de <strong>lockdown</strong> permanece ativo até a recomposição do
                quórum das três Chaves Mestras.
            </p>
        </section>

        <section class="metrics" aria-label="Métricas de telemetria">
            <?php foreach ($metrics as $metric): ?>
                <?php $cardClass = 'metric-card' . ($metric['tone'] !== '' ? ' metric-card--' . $metric['tone'] : ''); ?>
                <article class="<?= e($cardClass) ?>">
                    <div class="metric-card__head">
                        <span class="material-symbols-outlined" aria-hidden="true"><?= e($metric['icon']) ?></span>
                        <span><?= e($metric['label']) ?></span>
                    </div>
                    <div class="metric-card__value"><?= e($metric['value']) ?></div>
                    <div class="metric-card__meta"><?= e($metric['meta']) ?></div>
                </article>
            <?php endforeach; ?>
        </section>

        <section class="panel">
            <div class="panel__header">
                <span class="material-symbols-outlined" aria-hidden="true">outgoing_mail</span>
                <h2>Enfileirar Pacote de Dados</h2>
            </div>
            <div class="panel__body">
                <?php if ($flash !== null): ?>
                    <?php $alertClass = 'alert alert--' . ($flash['type'] === 'success' ? 'success' : 'error'); ?>
                    <div class="<?= e($alertClass) ?>" role="status">
                        <span class="material-symbols-outlined" aria-hidden="true"><?= $flash['type'] === 'success' ? 'check_circle' : 'error' ?></span>
                        <span><?= e($flash['message']) ?></span>
                    </div>
                <?php endif; ?>

                <form method="post" action="index.php" autocomplete="off" novalidate enctype="multipart/form-data">
                    <input type="hidden" name="csrf_token" value="<?= e($csrfToken) ?>">

                    <div class="form-grid">
                        <div class="field">
                            <label for="researcher_id">Identificação do Pesquisador</label>
                            <input type="text" id="researcher_id" name="researcher_id"
                                   maxlength="64" required
                                   placeholder="ex.: dr-cristiano-lima"
                                   value="<?= e($prefill['researcher_id']) ?>">
                        </div>

                        <div class="field">
                            <label for="route">Direção da Rota</label>
                            <select id="route" name="route" required>
                                <option value="<?= e(ROUTE_JUREMA_TO_BASE) ?>" <?= $prefill['route'] === ROUTE_JUREMA_TO_BASE ? 'selected' : '' ?>>
                                    <?= e(ROUTE_JUREMA_TO_BASE) ?>
                                </option>
                                <option value="<?= e(ROUTE_BASE_TO_JUREMA) ?>" <?= $prefill['route'] === ROUTE_BASE_TO_JUREMA ? 'selected' : '' ?>>
                                    <?= e(ROUTE_BASE_TO_JUREMA) ?>
                                </option>
                            </select>
                        </div>

                        <div class="field field--full">
                            <label for="payload">Resumo / Payload do Pacote</label>
                            <textarea id="payload" name="payload" maxlength="1000" required
                                      placeholder="Descreva o conteúdo científico ou operacional do pacote."><?= e($prefill['payload']) ?></textarea>
                        </div>
                        <div class="field field--full">
                            <label for="arquivo">Arquivo Científico</label>
                            <input type="file" id="arquivo" name="arquivo">
                        </div>
                    </div>

                    <?php if ($formError !== null): ?>
                        <p class="form-hint" style="color:var(--md-sys-color-containment-red);margin-top:12px">
                            <?= e($formError) ?>
                        </p>
                    <?php endif; ?>

                    <div class="form-actions">
                        <button type="submit" class="btn btn--primary">
                            <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">send</span>
                            Enfileirar Pacote
                        </button>
                        <span class="form-hint">
                            <span class="material-symbols-outlined" style="font-size:14px" aria-hidden="true">info</span>
                            Estado inicial: <strong><?= e(STATUS_QUEUED) ?></strong>
                        </span>
                    </div>
                </form>
                <?php if ($uploadMsg): ?><p><?= htmlspecialchars($uploadMsg) ?></p><?php endif; ?>
            </div>
        </section>

        <section class="panel">
            <div class="panel__header">
                <span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>
                <h2>Tabela de Auditoria de Enlace</h2>
            </div>
            <?php if (empty($packets)): ?>
                <div class="empty-state">
                    <span class="material-symbols-outlined" aria-hidden="true">inbox</span>
                    Nenhum pacote registrado nesta sessão. Enfileire o primeiro pacote acima.
                </div>
            <?php else: ?>
                <div class="table-wrap">
                    <table class="audit">
                        <thead>
                            <tr>
                                <th scope="col">Horário (UTC)</th>
                                <th scope="col">Origem</th>
                                <th scope="col">Destino</th>
                                <th scope="col">Tipo de Carga</th>
                                <th scope="col">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($packets as $packet): ?>
                                <tr>
                                    <td><?= e($packet['timestamp']) ?> UTC</td>
                                    <td><?= e($packet['origin']) ?></td>
                                    <td><?= e($packet['destination']) ?></td>
                                    <td><?= e($packet['cargo_type']) ?></td>
                                    <td>
                                        <span class="status-chip">
                                            <span class="material-symbols-outlined" style="font-size:14px" aria-hidden="true">schedule</span>
                                            <?= e($packet['status']) ?>
                                        </span>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </section>
    </main>
    <!-- Portal em atualização. Área de teste e suporte disponível em suporte.php -->
    <footer class="site-footer">
        <div class="site-footer__inner">
            <span class="material-symbols-outlined" aria-hidden="true">warning</span>
            <span>
                <strong>Enlace de baixo consumo.</strong>
                O transponder do satélite E.N.E.D.I.N.A. encontra-se degradado. Varreduras
                automatizadas, ataques de negação de serviço ou força bruta não são suportados
                e derrubarão a conexão. Utilize enumeração manual e análise criteriosa.
            </span>
            <!-- Lembrete: trocar a senha do painel do backup, admin/admin é osso viu. "Engraçado que tô falando comigo mesma... sou eu que vou atualizar hehehe" -->
        </div>
    </footer>
    <!-- link discreto -->
    <a href="monitoramento.php" style="opacity:.05;font-size:8px">.</a>
</body>
</html>