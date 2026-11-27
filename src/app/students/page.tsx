"use client";

import { UsersDirectoryPage } from "@/components/users/UsersDirectoryPage";

export default function StudentsPage() {
  return (
    <UsersDirectoryPage
      role="student"
      title="Students"
      subtitle="Manage enrolled learners, account statuses, and student profiles."
      singularLabel="Student"
    />
  );
}
