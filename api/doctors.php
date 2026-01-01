<?php
require_once 'config.php';
checkAuth();

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// GET - List doctors
if ($method === 'GET') {
    $stmt = $pdo->query("
        SELECT id, doctor_name, specialization, is_active, created_at
        FROM doctors
        ORDER BY doctor_name
    ");
    $doctors = $stmt->fetchAll();
    
    echo json_encode([
        'success' => true,
        'data' => $doctors
    ]);
}

// PUT - Toggle doctor status
if ($method === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id = $data['id'] ?? 0;
    $isActive = $data['is_active'] ?? false;
    
    $stmt = $pdo->prepare("UPDATE doctors SET is_active = ? WHERE id = ?");
    $stmt->execute([$isActive ? 1 : 0, $id]);
    
    logAudit($pdo, 'DOCTOR_STATUS_CHANGED', $id, 'doctors', 
             "Doctor " . ($isActive ? 'enabled' : 'disabled'));
    
    echo json_encode([
        'success' => true,
        'message' => 'Doctor status updated'
    ]);
}
?>