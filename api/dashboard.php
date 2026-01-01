<?php
require_once 'config.php';
checkAuth();

$pdo = getDB();

// Get today's date
$today = date('Y-m-d');

// Total appointments today
$stmt = $pdo->prepare("
    SELECT COUNT(*) as total 
    FROM appointments 
    WHERE appointment_date = ?
");
$stmt->execute([$today]);
$total = $stmt->fetch()['total'];

// Completed
$stmt = $pdo->prepare("
    SELECT COUNT(*) as count 
    FROM appointments 
    WHERE appointment_date = ? AND appointment_status = 'COMPLETED'
");
$stmt->execute([$today]);
$completed = $stmt->fetch()['count'];

// Cancelled
$stmt = $pdo->prepare("
    SELECT COUNT(*) as count 
    FROM appointments 
    WHERE appointment_date = ? AND appointment_status = 'CANCELLED'
");
$stmt->execute([$today]);
$cancelled = $stmt->fetch()['count'];

// No-show
$stmt = $pdo->prepare("
    SELECT COUNT(*) as count 
    FROM appointments 
    WHERE appointment_date = ? AND appointment_status = 'NO_SHOW'
");
$stmt->execute([$today]);
$noShow = $stmt->fetch()['count'];

// Doctor-wise breakdown
$stmt = $pdo->prepare("
    SELECT d.doctor_name, COUNT(a.id) as count
    FROM doctors d
    LEFT JOIN appointments a ON d.id = a.doctor_id AND a.appointment_date = ?
    WHERE d.is_active = 1
    GROUP BY d.id, d.doctor_name
");
$stmt->execute([$today]);
$doctorBreakdown = $stmt->fetchAll();

echo json_encode([
    'success' => true,
    'data' => [
        'stats' => [
            'total' => (int)$total,
            'completed' => (int)$completed,
            'cancelled' => (int)$cancelled,
            'noShow' => (int)$noShow
        ],
        'doctorBreakdown' => $doctorBreakdown
    ]
]);
?>