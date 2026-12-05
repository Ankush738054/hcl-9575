package org.hcl.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "companies")
public class Company extends BaseEntity{
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recuriter_id",nullable = false,unique = true)
    private User recuriter;
    @Column(nullable = false)
    private String name;
    private String description;
    private String website;
    private String location;

    public Company() {
    }

    public User getRecuriter() {
        return recuriter;
    }

    public void setRecuriter(User recuriter) {
        this.recuriter = recuriter;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getWebsite() {
        return website;
    }

    public void setWebsite(String website) {
        this.website = website;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }
}
