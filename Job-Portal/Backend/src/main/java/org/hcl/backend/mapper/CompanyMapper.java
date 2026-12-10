package org.hcl.backend.mapper;

import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.CompanyResponse;
import org.hcl.backend.entity.Company;
import org.springframework.stereotype.Component;

@Component
public class CompanyMapper {
    public CompanyResponse toResponse(Company company){
        return new CompanyResponse(
                company.getId(),
                company.getName(),
                company.getDescription(),
                company.getWebsite(),
                company.getLocation()
        );
    }
    public Company toEntity(CompanyRequest request){
        Company company = new Company();
        company.setName(request.name());
        company.setDescription(request.description());
        company.setWebsite(request.website());
        company.setLocation(request.location());
        return company;
    }

    public void updateEntity(Company company, CompanyRequest request) {
        company.setName(request.name());
        company.setDescription(request.description());
        company.setWebsite(request.website());
        company.setLocation(request.location());
    }
}
