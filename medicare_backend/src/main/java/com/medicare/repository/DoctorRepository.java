package com.medicare.repository;

import com.medicare.entity.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    Optional<Doctor> findByUserId(Long userId);
    List<Doctor> findByUserStatus(UserStatus status);
    boolean existsBySpecializationId(Long specializationId);

    @Query("select d from Doctor d where (:q is null or lower(d.user.name) like lower(concat('%',:q,'%')) or lower(d.specialization.name) like lower(concat('%',:q,'%')) or lower(d.location) like lower(concat('%',:q,'%'))) and d.user.status='ACTIVE'")
    List<Doctor> search(@Param("q") String q);
}
