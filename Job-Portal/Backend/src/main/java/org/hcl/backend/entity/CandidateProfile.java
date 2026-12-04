package org.hcl.backend.entity;

import jakarta.persistence.*;

@Entity
@OneToOne
public class CandidateProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long user_id;
    private String phone;
    private String headline;
    private String skills;
    private Integer experienceYears;
    private String education;
}
