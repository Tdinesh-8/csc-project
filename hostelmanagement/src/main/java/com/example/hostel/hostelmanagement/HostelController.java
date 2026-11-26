package com.example.hostel.hostelmanagement;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api")
@CrossOrigin
public class HostelController {
    private final StudentRepository studentRepository;
    private final RoomRepository roomRepository;
    public HostelController(StudentRepository studentRepository, RoomRepository roomRepository) {
        this.studentRepository = studentRepository;
        this.roomRepository = roomRepository;
    }
    // ================= STUDENT APIs =================
    @PostMapping("/students")
    public ResponseEntity<?> addStudent(@RequestBody Student student) {
        if (student.getName() == null || student.getName().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Student name is required.");
        }
        if (student.getEmail() == null || student.getEmail().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Student email is required.");
        }
        if (student.getRoomNumber() != null && !student.getRoomNumber().trim().isEmpty()) {
            String roomNumber = student.getRoomNumber().trim();
            Room room = roomRepository.findByRoomNumber(roomNumber);
            if (room == null) {
                return ResponseEntity.badRequest().body("Room " + roomNumber + " does not exist.");
            }
            if (room.getOccupied() >= room.getCapacity()) {
                return ResponseEntity.badRequest().body("Room " + roomNumber + " is full.");
            }
            room.setOccupied(room.getOccupied() + 1);
            updateRoomStatus(room);
            roomRepository.save(room);
            student.setRoomNumber(roomNumber);
        }
        return ResponseEntity.ok(studentRepository.save(student));
    }
    @GetMapping("/students")
    public List<Student> getStudents() {
        return studentRepository.findAll();
    }
    // ================= GET STUDENT =================
    @GetMapping("/students/{id}")
    public ResponseEntity<?> getStudent(@PathVariable Long id) {
        Student student = studentRepository.findById(id).orElse(null);
        if (student == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Student not found.");
        }
        return ResponseEntity.ok(student);
    }
    // ================= UPDATE STUDENT =================
    @PutMapping("/students/{id}")
    public ResponseEntity<?> updateStudent(@PathVariable Long id, @RequestBody Student updatedStudent) {
        Student existingStudent = studentRepository.findById(id).orElse(null);
        if (existingStudent == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Student not found.");
        }
        String oldRoomNumber = existingStudent.getRoomNumber();
        String newRoomNumber = updatedStudent.getRoomNumber();
        if (newRoomNumber != null) {
            newRoomNumber = newRoomNumber.trim();
        }
        if (oldRoomNumber == null) {
            oldRoomNumber = "";
        }
        if (newRoomNumber == null) {
            newRoomNumber = "";
        }
        if (!oldRoomNumber.equals(newRoomNumber)) {
            if (!newRoomNumber.isEmpty()) {
                Room newRoom = roomRepository.findByRoomNumber(newRoomNumber);
                if (newRoom == null) {
                    return ResponseEntity.badRequest().body("Room " + newRoomNumber + " does not exist.");
                }
                if (newRoom.getOccupied() >= newRoom.getCapacity()) {
                    return ResponseEntity.badRequest().body("Room " + newRoomNumber + " is full.");
                }
                newRoom.setOccupied(newRoom.getOccupied() + 1);
                updateRoomStatus(newRoom);
                roomRepository.save(newRoom);
            }
            if (!oldRoomNumber.isEmpty()) {
                Room oldRoom = roomRepository.findByRoomNumber(oldRoomNumber);
                if (oldRoom != null && oldRoom.getOccupied() > 0) {
                    oldRoom.setOccupied(oldRoom.getOccupied() - 1);
                    updateRoomStatus(oldRoom);
                    roomRepository.save(oldRoom);
                }
            }
        }
        existingStudent.setName(updatedStudent.getName());
        existingStudent.setEmail(updatedStudent.getEmail());
        existingStudent.setPhone(updatedStudent.getPhone());
        existingStudent.setPassword(updatedStudent.getPassword());
        existingStudent.setDepartment(updatedStudent.getDepartment());
        existingStudent.setRoomNumber(newRoomNumber.isEmpty() ? null : newRoomNumber);
        return ResponseEntity.ok(studentRepository.save(existingStudent));
    }
    // ================= DELETE STUDENT =================
    @DeleteMapping("/students/{id}")
    public ResponseEntity<?> deleteStudent(@PathVariable Long id) {
        Student student = studentRepository.findById(id).orElse(null);
        if (student == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Student not found.");
        }
        if (student.getRoomNumber() != null && !student.getRoomNumber().trim().isEmpty()) {
            Room room = roomRepository.findByRoomNumber(student.getRoomNumber());
            if (room != null && room.getOccupied() > 0) {
                room.setOccupied(room.getOccupied() - 1);
                updateRoomStatus(room);
                roomRepository.save(room);
            }
        }
        studentRepository.deleteById(id);
        return ResponseEntity.ok("Student deleted successfully.");
    }
    // ================= ADD ROOM =================
    @PostMapping("/rooms")
    public ResponseEntity<?> addRoom(@RequestBody Room room) {
        if (room.getRoomNumber() == null || room.getRoomNumber().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Room number is required.");
        }
        if (room.getFloor() == null || room.getFloor().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Floor is required.");
        }
        if (room.getCapacity() <= 0) {
            return ResponseEntity.badRequest().body("Capacity must be greater than 0.");
        }
        String roomNumber = room.getRoomNumber().trim();
        if (roomRepository.findByRoomNumber(roomNumber) != null) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Room " + roomNumber + " already exists.");
        }
        room.setRoomNumber(roomNumber);
        room.setFloor(room.getFloor().trim());
        room.setOccupied(0);
        room.setStatus("AVAILABLE");
        return ResponseEntity.ok(roomRepository.save(room));
    }
    // ================= GET ALL ROOMS =================
    @GetMapping("/rooms")
    public List<Room> getRooms() {
        return roomRepository.findAll();
    }
    // ================= GET ROOM =================
    @GetMapping("/rooms/{id}")
    public ResponseEntity<?> getRoom(@PathVariable Long id) {
        Room room = roomRepository.findById(id).orElse(null);
        if (room == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Room not found.");
        }
        return ResponseEntity.ok(room);
    }
    // ================= UPDATE ROOM =================
    @PutMapping("/rooms/{id}")
    public ResponseEntity<?> updateRoom(@PathVariable Long id, @RequestBody Room updatedRoom) {
        Room existingRoom = roomRepository.findById(id).orElse(null);
        if (existingRoom == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Room not found.");
        }
        if (updatedRoom.getRoomNumber() == null || updatedRoom.getRoomNumber().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Room number is required.");
        }
        if (updatedRoom.getFloor() == null || updatedRoom.getFloor().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Floor is required.");
        }
        if (updatedRoom.getCapacity() <= 0) {
            return ResponseEntity.badRequest().body("Capacity must be greater than 0.");
        }
        String oldRoomNumber = existingRoom.getRoomNumber();
        String newRoomNumber = updatedRoom.getRoomNumber().trim();
        Room duplicateRoom = roomRepository.findByRoomNumber(newRoomNumber);
        if (duplicateRoom != null && !duplicateRoom.getId().equals(id)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Room " + newRoomNumber + " already exists.");
        }
        if (updatedRoom.getCapacity() < existingRoom.getOccupied()) {
            return ResponseEntity.badRequest().body("Capacity cannot be less than current occupied beds: " + existingRoom.getOccupied());
        }
        existingRoom.setRoomNumber(newRoomNumber);
        existingRoom.setFloor(updatedRoom.getFloor().trim());
        existingRoom.setCapacity(updatedRoom.getCapacity());
        updateRoomStatus(existingRoom);
        Room savedRoom = roomRepository.save(existingRoom);
        if (!oldRoomNumber.equals(newRoomNumber)) {
            List<Student> students = studentRepository.findByRoomNumber(oldRoomNumber);
            for (Student student : students) {
                student.setRoomNumber(newRoomNumber);
            }
            studentRepository.saveAll(students);
        }
        return ResponseEntity.ok(savedRoom);
    }
    // ================= DELETE ROOM =================
    @DeleteMapping("/rooms/{id}")
    public ResponseEntity<?> deleteRoom(@PathVariable Long id) {
        Room room = roomRepository.findById(id).orElse(null);
        if (room == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Room not found.");
        }
        List<Student> students = studentRepository.findByRoomNumber(room.getRoomNumber());
        if (!students.isEmpty()) {
            return ResponseEntity.badRequest().body("Cannot delete Room " + room.getRoomNumber() + ". " + students.size() + " student(s) are assigned to this room.");
        }
        roomRepository.deleteById(id);
        return ResponseEntity.ok("Room deleted successfully.");
    }
    // ================= ROOM STATUS =================
    private void updateRoomStatus(Room room) {
        if (room.getOccupied() >= room.getCapacity()) {
            room.setStatus("FULL");
        } else {
            room.setStatus("AVAILABLE");
        }
    }
}