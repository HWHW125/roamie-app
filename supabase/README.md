# Supabase setup

The migrations create and maintain:

- `profiles`
- `trips`
- `moments`
- `moment_photos`
- profile and `updated_at` triggers
- indexes and Row Level Security policies
- the private `moment-photos` and `avatars` Storage buckets and object policies
- the `avatar_path` compatibility update and profile insert policy for existing projects

Apply it with the Supabase CLI when the local project is linked:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Alternatively, review and execute the migration in the Supabase SQL Editor.

Before applying it to an existing backend, compare the table names, columns, triggers, and policies with the existing schema. Do not run it unchanged if those objects already have incompatible definitions.
