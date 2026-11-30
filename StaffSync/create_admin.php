<?php
require_once __DIR__ . "/Login/db.php";

$email    = "newadmin@staffsync.local";
$username = "new_admin";
$password = "YourAdminPass123!";
$contact  = "09123456789";
$role     = "admin";

$passwordHash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $pdo->prepare(
    "INSERT INTO `users` (`email`, `username`, `password`, `password_hash`, `role`, `contact`)
     VALUES (?, ?, ?, ?, ?, ?)"
);
$stmt->execute([$email, $username, $password, $passwordHash, $role, $contact]);

echo "Admin account created.";