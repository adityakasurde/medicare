package com.medicare.entity; import jakarta.persistence.*;
@Entity public class Specialization { @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id; @Column(unique=true,nullable=false) public String name; public String description; }
