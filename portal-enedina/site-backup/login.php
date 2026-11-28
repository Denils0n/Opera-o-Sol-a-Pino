<?php
declare(strict_types=1);
session_start();
$error = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = (string) ($_POST['username'] ?? '');
    $pass = (string) ($_POST['password'] ?? '');
    $conn = new mysqli('localhost', 'admin', 'admin', 'enedina');
    $q = "SELECT * FROM users WHERE username = '$user' AND password = '$pass'";
    $res = $conn->query($q);
    if ($res && $res->num_rows > 0) {
        $_SESSION['logged_in'] = true;
        header('Location: suporte.php');
        exit;
    } else {
        $error = 'Credenciais inválidas.';
    }
}
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Login — E.N.E.D.I.N.A.</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <main class="page">
        <section class="panel">
            <div class="panel__header">
                <span class="material-symbols-outlined" aria-hidden="true">lock</span>
                <h2>Login</h2>
            </div>
            <div class="panel__body">
                <?php if ($error): ?>
                    <p style="color:var(--md-sys-color-containment-red)"><?= htmlspecialchars($error) ?></p>
                <?php endif; ?>
                <form method="post" action="login.php">
                    <div class="field">
                        <label for="username">Usuário</label>
                        <input type="text" id="username" name="username" required>
                    </div>
                    <div class="field">
                        <label for="password">Senha</label>
                        <input type="password" id="password" name="password" required>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn--primary">Entrar</button>
                    </div>
                </form>
            </div>
        </section>
    </main>
</body>
</html>
