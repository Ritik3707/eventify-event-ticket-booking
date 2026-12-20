-- Enforce case-insensitive uniqueness for user email addresses
CREATE UNIQUE INDEX "User_email_lower_key"
ON "User" (LOWER("email"));
