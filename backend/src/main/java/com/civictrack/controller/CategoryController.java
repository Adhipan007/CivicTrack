package com.civictrack.controller;

import com.civictrack.document.Category;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.exception.ResourceNotFoundException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.CategoryRepository;
import com.civictrack.repository.ReportRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryRepository categoryRepository;
    private final ReportRepository reportRepository;
    private final CivicMapper mapper;

    public CategoryController(CategoryRepository categoryRepository, ReportRepository reportRepository, CivicMapper mapper) {
        this.categoryRepository = categoryRepository;
        this.reportRepository = reportRepository;
        this.mapper = mapper;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryDto>>> list(@RequestParam(defaultValue = "false") boolean active) {
        List<Category> cats = active ? categoryRepository.findByActiveTrue() : categoryRepository.findAll();
        return ResponseEntity.ok(ApiResponse.ok(cats.stream().map(mapper::toCategoryDto).toList()));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CategoryDto>> create(@Valid @RequestBody CategoryRequest req) {
        if (categoryRepository.findByNameIgnoreCase(req.name().trim()).isPresent()) {
            throw new BusinessRuleException("Category already exists.", HttpStatus.CONFLICT);
        }
        Category c = new Category();
        c.setName(req.name().trim());
        c.setDescription(req.description() != null ? req.description().trim() : "");
        c.setActive(req.active());
        c.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Category created.", mapper.toCategoryDto(categoryRepository.save(c))));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CategoryDto>> update(@PathVariable String id, @Valid @RequestBody CategoryRequest req) {
        Category c = categoryRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Category not found."));
        c.setName(req.name().trim());
        c.setDescription(req.description() != null ? req.description().trim() : "");
        c.setActive(req.active());
        return ResponseEntity.ok(ApiResponse.ok("Category updated.", mapper.toCategoryDto(categoryRepository.save(c))));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        if (reportRepository.countByCategoryId(id) > 0) {
            throw new BusinessRuleException("Cannot delete category with linked reports.", HttpStatus.CONFLICT);
        }
        categoryRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Category deleted.", null));
    }
}
