package com.projects.selfdrop.android.ui

import com.projects.selfdrop.android.data.Chat
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ChatSelectionTest {

    private fun chat(id: String) = Chat(id = id, name = id)

    @Test
    fun reopensTheRememberedChatWhenItStillExists() {
        val chats = listOf(chat("general"), chat("work"), chat("photos"))

        assertEquals("work", initialChatId(chats, "work"))
    }

    @Test
    fun fallsBackToTheFirstChatWhenTheRememberedChatWasDeleted() {
        val chats = listOf(chat("general"), chat("work"))

        assertEquals("general", initialChatId(chats, "deleted-chat"))
    }

    @Test
    fun picksTheFirstChatWhenNothingWasRemembered() {
        val chats = listOf(chat("general"), chat("work"))

        assertEquals("general", initialChatId(chats, null))
    }

    @Test
    fun returnsNullWhenThereAreNoChats() {
        assertNull(initialChatId(emptyList(), "work"))
    }
}
