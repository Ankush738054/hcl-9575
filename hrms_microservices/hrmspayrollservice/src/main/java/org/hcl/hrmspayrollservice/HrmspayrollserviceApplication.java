package org.hcl.hrmspayrollservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients(basePackages = "org.hcl.hrmspayrollservice.client")
public class HrmspayrollserviceApplication {

    public static void main(String[] args) {

        SpringApplication.run(HrmspayrollserviceApplication.class, args);

    }

}
