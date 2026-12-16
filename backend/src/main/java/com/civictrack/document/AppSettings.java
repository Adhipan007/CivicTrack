package com.civictrack.document;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "app_settings")
public class AppSettings {
    @Id
    private String id = "global";
    private String municipalityName;
    private int defaultSlaDays;
    private int highSlaDays;
    private int urgentSlaDays;
    private boolean allowPublicTracking;
    private int maxImagesPerReport;
    private Instant updatedAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getMunicipalityName() { return municipalityName; }
    public void setMunicipalityName(String municipalityName) { this.municipalityName = municipalityName; }
    public int getDefaultSlaDays() { return defaultSlaDays; }
    public void setDefaultSlaDays(int defaultSlaDays) { this.defaultSlaDays = defaultSlaDays; }
    public int getHighSlaDays() { return highSlaDays; }
    public void setHighSlaDays(int highSlaDays) { this.highSlaDays = highSlaDays; }
    public int getUrgentSlaDays() { return urgentSlaDays; }
    public void setUrgentSlaDays(int urgentSlaDays) { this.urgentSlaDays = urgentSlaDays; }
    public boolean isAllowPublicTracking() { return allowPublicTracking; }
    public void setAllowPublicTracking(boolean allowPublicTracking) { this.allowPublicTracking = allowPublicTracking; }
    public int getMaxImagesPerReport() { return maxImagesPerReport; }
    public void setMaxImagesPerReport(int maxImagesPerReport) { this.maxImagesPerReport = maxImagesPerReport; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
