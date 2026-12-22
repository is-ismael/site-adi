"use client";

import AdminGuard from "@/components/AdminGuard";
import AlbumManager from "@/components/AlbumManager";

export default function AlbunsAdminPage() {
  return (
    <AdminGuard need="editor">
      <AlbumManager />
    </AdminGuard>
  );
}
