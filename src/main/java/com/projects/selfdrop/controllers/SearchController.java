package com.projects.selfdrop.controllers;

import com.projects.selfdrop.dtos.responses.FileDto;
import com.projects.selfdrop.interfaces.IFileService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/search")
class SearchController {
    private final IFileService fileService;

    public SearchController(IFileService fileService) {
        this.fileService = fileService;
    }

    @GetMapping
    public ResponseEntity<List<FileDto>> search(
            @RequestParam @NotBlank String q,
            @RequestParam(required = false) String chatId,
            @RequestParam(required = false) Integer limit) {
        return ResponseEntity.ok(fileService.search(q, chatId, limit));
    }
}
