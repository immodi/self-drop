package com.projects.selfdrop.utils;

/** Filename helpers for client-supplied upload names. */
public final class FileNames {
    private FileNames() {
    }

    /**
     * Drops directory components from a client-supplied filename.
     *
     * <p>Folder uploads send relative paths such as {@code photos/2026/a.jpg}
     * (or Windows-style backslashes). The server stores only the base name so
     * items remain simple single-file entries.</p>
     */
    public static String baseName(String name) {
        if (name == null) {
            return null;
        }
        String normalized = name.replace('\\', '/');
        int slash = normalized.lastIndexOf('/');
        String base = slash >= 0 ? normalized.substring(slash + 1) : normalized;
        return base.isEmpty() ? null : base;
    }
}
