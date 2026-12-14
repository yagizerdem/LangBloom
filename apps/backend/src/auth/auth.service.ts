import { Injectable } from '@nestjs/common';
import { AppError } from '../errors/app-error.ts';
import type { AuthUser } from './domain/auth-user.ts';
import type { SignUpDto } from './domain/sign-up.ts';
import { supabaseAdmin } from '../lib/supabase-admin.ts';
import { db } from '../db.ts';
import { Prisma } from '../generated/prisma/client.ts';

@Injectable()
export class AuthService {
  async signUpUser(signUpDto: SignUpDto): Promise<AuthUser> {
    await this.ensureUserNotExistByEmail(signUpDto.email);
    // Supabase enforces unique emails but not unique userNames (they live in user_metadata).
    await this.ensureUserNotExistByUserName(signUpDto.userName);

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: signUpDto.email,
      password: signUpDto.password,
      // Skips email verification: fine for dev, revisit before production.
      email_confirm: true,
      user_metadata: { userName: signUpDto.userName },
    });

    if (error) {
      if (error.code === 'email_exists') {
        throw AppError.conflict('User with the given email already exists');
      }
      if (error.code === 'weak_password') {
        throw AppError.badRequest(error.message);
      }
      throw AppError.internal();
    }

    return {
      id: data.user.id,
      email: data.user.email!,
      userName: signUpDto.userName,
    };
  }

  async ensureUserExistByEmail(email: string): Promise<AuthUser> {
    const user = await this.findUserByEmail(email);
    if (!user) {
      throw AppError.notFound('User with the given email does not exist');
    }
    return user;
  }

  async ensureUserNotExistByEmail(email: string): Promise<void> {
    if (await this.findUserByEmail(email)) {
      throw AppError.conflict('User with the given email already exists');
    }
  }

  async ensureUserExistByUserName(userName: string): Promise<AuthUser> {
    const user = await this.findUserByUserName(userName);
    if (!user) {
      throw AppError.notFound('User with the given userName does not exist');
    }
    return user;
  }

  async ensureUserNotExistByUserName(userName: string): Promise<void> {
    if (await this.findUserByUserName(userName)) {
      throw AppError.conflict('User with the given userName already exists');
    }
  }

  async ensureUserExistById(id: string): Promise<AuthUser> {
    const user = await this.findUserById(id);
    if (!user) {
      throw AppError.notFound('User with the given id does not exist');
    }
    return user;
  }

  async ensureUserNotExistById(id: string): Promise<void> {
    if (await this.findUserById(id)) {
      throw AppError.conflict('User with the given id already exists');
    }
  }

  // The Supabase admin API can only look users up by id, so read auth.users directly.
  private findUserByEmail(email: string): Promise<AuthUser | null> {
    return this.findUser(Prisma.sql`lower(email) = lower(${email})`);
  }

  private findUserByUserName(userName: string): Promise<AuthUser | null> {
    return this.findUser(
      Prisma.sql`lower(raw_user_meta_data->>'userName') = lower(${userName})`,
    );
  }

  private findUserById(id: string): Promise<AuthUser | null> {
    // Compare as text so a malformed id is "not found" instead of a uuid cast error.
    return this.findUser(Prisma.sql`id::text = ${id}`);
  }

  private async findUser(where: Prisma.Sql): Promise<AuthUser | null> {
    const rows = await db.$queryRaw<AuthUser[]>`
      select id::text as id, email, raw_user_meta_data->>'userName' as "userName"
      from auth.users
      where ${where}
      limit 1
    `;
    return rows[0] ?? null;
  }
}
