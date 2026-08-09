package com.medicare.entity;
import com.fasterxml.jackson.annotation.JsonIgnore; import jakarta.persistence.*; import java.time.*;
@Entity @Table(name="users") public class User {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(nullable=false) public String name; @Column(nullable=false,unique=true) public String email; @JsonIgnore @Column(nullable=false) public String password; public String phone;
 @Enumerated(EnumType.STRING) @Column(nullable=false) public Role role; @Enumerated(EnumType.STRING) @Column(nullable=false) public UserStatus status=UserStatus.ACTIVE;
 public LocalDateTime createdAt=LocalDateTime.now(); public LocalDateTime updatedAt=LocalDateTime.now();
 @PreUpdate void touch(){updatedAt=LocalDateTime.now();}
}
