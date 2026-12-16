package com.civictrack;

import com.civictrack.config.RootEnvLoader;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CivicTrackApplication {
    public static void main(String[] args) {
        RootEnvLoader.loadIntoSystemPropertiesIfMissing();
        SpringApplication.run(CivicTrackApplication.class, args);
    }
}
