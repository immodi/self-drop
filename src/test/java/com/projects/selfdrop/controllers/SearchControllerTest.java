package com.projects.selfdrop.controllers;

import com.projects.selfdrop.dtos.responses.FileDto;
import com.projects.selfdrop.interfaces.IFileService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(SearchController.class)
public class SearchControllerTest {
    private static final String CHAT_ID = "chat-1";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private IFileService fileService;

    @Test
    void shouldSearchGlobally() throws Exception {
        FileDto item = new FileDto(2L, "id-2", CHAT_ID, "text", "hello world", null, null, 11L, 1000L);
        when(fileService.search("hello", null, null)).thenReturn(List.of(item));

        mockMvc.perform(get("/search").param("q", "hello"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value("id-2"))
                .andExpect(jsonPath("$[0].text").value("hello world"));

        verify(fileService).search("hello", null, null);
    }

    @Test
    void shouldSearchWithinAChatWithLimit() throws Exception {
        when(fileService.search("photo", CHAT_ID, 5)).thenReturn(List.of());

        mockMvc.perform(get("/search")
                        .param("q", "photo")
                        .param("chatId", CHAT_ID)
                        .param("limit", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        verify(fileService).search("photo", CHAT_ID, 5);
    }

    @Test
    void shouldRejectABlankQuery() throws Exception {
        mockMvc.perform(get("/search").param("q", "  "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Validation failed"))
                .andExpect(jsonPath("$.errors.q").exists());

        verifyNoInteractions(fileService);
    }

    @Test
    void shouldRejectAMissingQuery() throws Exception {
        mockMvc.perform(get("/search"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Bad request"))
                .andExpect(jsonPath("$.detail").value("Missing required request parameter: q."));

        verifyNoInteractions(fileService);
    }

    @Test
    void shouldRejectANonNumericLimit() throws Exception {
        mockMvc.perform(get("/search").param("q", "hello").param("limit", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Invalid value for parameter 'limit'."));

        verifyNoInteractions(fileService);
    }
}
