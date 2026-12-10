package org.hcl.backend.service.impl;

import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.CompanyResponse;
import org.hcl.backend.dto.CompanySaveResult;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.CompanyMapper;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.CompanyService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class CompanyServiceImpl implements CompanyService {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final CompanyMapper companyMapper;

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    public CompanyServiceImpl(CompanyRepository companyRepository, UserRepository userRepository, CompanyMapper companyMapper) {
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.companyMapper = companyMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public CompanyResponse getMyCompany(String email) {
        User user = findUserByEmail(email);
        Company company = companyRepository.findByRecruiter(user).orElseThrow(()-> new ResourceNotFoundException("Company not found for this recruiter"));
        return companyMapper.toResponse(company);
    }

    @Override
    @Transactional
    public CompanySaveResult saveMyCompany(String email, CompanyRequest request) {
        User user = userRepository.findByEmail(email).orElseThrow(()-> new ResourceNotFoundException("User does not exist"));
        Optional<Company> existing = companyRepository.findByRecruiter(user);
        Company company;
        boolean created;
        if (existing.isPresent()){
            company = existing.get();
            companyMapper.updateEntity(company, request);
            created = false;
        }
        else {
            company = companyMapper.toEntity(request);
            company.setRecruiter(user);
            created = true;
        }
        Company saved = companyRepository.save(company);
        return new CompanySaveResult(companyMapper.toResponse(saved),created);
    }
}
