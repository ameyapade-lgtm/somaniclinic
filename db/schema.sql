-- Complete schema with sample data

CREATE TABLE doctors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_name VARCHAR(100) NOT NULL,
    specialization VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE patients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    whatsapp_number VARCHAR(20) NOT NULL UNIQUE,
    patient_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE doctor_slots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    slot_date DATE NOT NULL,
    slot_hour TIME NOT NULL,
    max_capacity INT DEFAULT 4,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (doctor_id, slot_date, slot_hour),
    FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);

CREATE TABLE appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    slot_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_hour TIME NOT NULL,
    appointment_status ENUM('BOOKED', 'CANCELLED', 'NO_SHOW', 'COMPLETED') DEFAULT 'BOOKED',
    booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    cancelled_at TIMESTAMP NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (slot_id) REFERENCES doctor_slots(id)
);

CREATE TABLE conversation_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    whatsapp_number VARCHAR(20) NOT NULL UNIQUE,
    current_state VARCHAR(50) NOT NULL,
    selected_doctor_id INT NULL,
    selected_date DATE NULL,
    selected_slot_hour TIME NULL,
    last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (selected_doctor_id) REFERENCES doctors(id)
);

CREATE TABLE conversation_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    whatsapp_number VARCHAR(20) NOT NULL,
    message_direction ENUM('INBOUND', 'OUTBOUND') NOT NULL,
    message_text TEXT,
    related_state VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE system_audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_type VARCHAR(50),
    reference_id INT,
    reference_table VARCHAR(50),
    event_description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sample data
INSERT INTO doctors (doctor_name, specialization, is_active) VALUES
('Dr. Sarah Smith', 'General Medicine', TRUE),
('Dr. Michael Johnson', 'Pediatrics', TRUE);

INSERT INTO patients (whatsapp_number, patient_name) VALUES
('+919876543210', 'Raj Kumar'),
('+919876543211', 'Priya Sharma');

-- Create slots for next 7 days
INSERT INTO doctor_slots (doctor_id, slot_date, slot_hour, max_capacity, is_active)
SELECT 
    d.id,
    DATE_ADD(CURDATE(), INTERVAL day_offset DAY),
    TIME(CONCAT(hour, ':00:00')),
    4,
    TRUE
FROM doctors d
CROSS JOIN (SELECT 0 AS day_offset UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) days
CROSS JOIN (SELECT 9 AS hour UNION SELECT 10 UNION SELECT 11 UNION SELECT 14 UNION SELECT 15 UNION SELECT 16 UNION SELECT 17) hours
WHERE d.is_active = TRUE;