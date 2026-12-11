package com.projects.selfdrop.android.ui

import com.projects.selfdrop.android.data.Chat

/**
 * The chat to open on launch: the remembered one when it still exists,
 * otherwise the first chat in the list.
 */
internal fun initialChatId(chats: List<Chat>, rememberedChatId: String?): String? =
    rememberedChatId?.takeIf { remembered -> chats.any { it.id == remembered } }
        ?: chats.firstOrNull()?.id
