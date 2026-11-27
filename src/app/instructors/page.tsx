"use client";

import { UsersDirectoryPage } from "@/components/users/UsersDirectoryPage";

export default function InstructorsPage() {
  return (
    <UsersDirectoryPage
      role="instructor"
      title="Instructors"
      subtitle="Manage Netcoder faculty, course assignments, and instructor accounts."
      singularLabel="Instructor"
    />
  );
}
