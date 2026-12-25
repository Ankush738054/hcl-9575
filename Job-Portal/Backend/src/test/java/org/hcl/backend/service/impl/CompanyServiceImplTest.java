package org.hcl.backend.service.impl;

import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.CompanyResponse;
import org.hcl.backend.dto.CompanySaveResult;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.hcl.backend.mapper.CompanyMapper;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CompanyServiceImplTest {

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CompanyMapper companyMapper;

    @InjectMocks
    private CompanyServiceImpl companyService;

    @Test
    void saveMyCompany_whenCompanyDoesNotExist_returnsCreatedTrue() {
        User recruiter = new User();
        ReflectionTestUtils.setField(recruiter, "id", 2L);
        recruiter.setEmail("recruiter@example.com");
        recruiter.setRole(Role.RECRUITER);
        CompanyRequest request = new CompanyRequest("Acme Corp", "Tech company", "https://acme.example.com", "Bangalore");
        Company company = new Company();
        CompanyResponse response = new CompanyResponse(5L, "Acme Corp", "Tech company", "https://acme.example.com", "Bangalore", null, null);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.empty());
        when(companyMapper.toEntity(request)).thenReturn(company);
        when(companyRepository.save(company)).thenReturn(company);
        when(companyMapper.toResponse(company)).thenReturn(response);

        CompanySaveResult actual = companyService.saveMyCompany("recruiter@example.com", request);

        assertThat(actual.created()).isTrue();
        assertThat(actual.company()).isEqualTo(response);
        assertThat(company.getRecruiter()).isEqualTo(recruiter);
    }

    @Test
    void saveMyCompany_whenCompanyExists_returnsCreatedFalse() {
        User recruiter = new User();
        ReflectionTestUtils.setField(recruiter, "id", 2L);
        recruiter.setEmail("recruiter@example.com");
        recruiter.setRole(Role.RECRUITER);
        CompanyRequest request = new CompanyRequest("Acme Updated", "Product company", "https://acme.example.com", "Pune");
        Company existing = new Company();
        ReflectionTestUtils.setField(existing, "id", 5L);
        existing.setRecruiter(recruiter);
        CompanyResponse response = new CompanyResponse(5L, "Acme Updated", "Product company", "https://acme.example.com", "Pune", null, null);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.of(existing));
        when(companyRepository.save(existing)).thenReturn(existing);
        when(companyMapper.toResponse(existing)).thenReturn(response);

        CompanySaveResult actual = companyService.saveMyCompany("recruiter@example.com", request);

        verify(companyMapper).updateEntity(existing, request);
        assertThat(actual.created()).isFalse();
        assertThat(actual.company()).isEqualTo(response);
    }
}
