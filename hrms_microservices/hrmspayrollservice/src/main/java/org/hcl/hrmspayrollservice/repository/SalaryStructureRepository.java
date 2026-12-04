package org.hcl.hrmspayrollservice.repository;

import org.hcl.hrmspayrollservice.*;

import java.util.Optional;

import org.hcl.hrmspayrollservice.entity.SalaryStructure;
import org.springframework.data.jpa.repository.JpaRepository;



public interface SalaryStructureRepository
        extends JpaRepository<SalaryStructure, Long> {

    Optional<SalaryStructure> findByEmployeeId(Long employeeId);
}