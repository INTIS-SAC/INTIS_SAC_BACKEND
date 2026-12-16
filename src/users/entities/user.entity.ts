import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import * as bcrypt from 'bcryptjs';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120 })
  name: string;

  @Column({ length: 120, unique: true })
  email: string;

  // select: false → no se devuelve en queries normales;
  // findByEmail lo fuerza con addSelect('user.password')
  @Column({ length: 255, select: false })
  password: string;

  @Column({ name: 'clientName', length: 120, nullable: true })
  clientName?: string;

  @Column({ length: 80, nullable: true })
  area?: string;

  @Column({ length: 80, nullable: true })
  cargo?: string;

  @Column({
    type: 'enum',
    enum: ['Administrador', 'Técnico', 'Auditor', 'Solicitante'],
    default: 'Solicitante',
  })
  role: string;

  @Column({ type: 'date' })
  date: Date;

  // tinyint(1) ↔ boolean en TypeORM
  @Column({ type: 'tinyint', default: 1 })
  active: boolean;

  // ─── SEGURIDAD ADICIONAL (medida extra al bcrypt) ───
  @Column({ name: 'failedAttempts', type: 'int', default: 0 })
  failedAttempts: number;

  @Column({ name: 'lockedUntil', type: 'timestamp', nullable: true })
  lockedUntil: Date | null;

  @Column({ name: 'lastLoginAt', type: 'timestamp', nullable: true })
  lastLoginAt: Date | null;

  @Column({
    name: 'createdAt',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  @Column({
    name: 'updatedAt',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;

  /**
   * Hash automático en INSERT/UPDATE.
   * ✅ Solo hashea si:
   *   1) hay password
   *   2) NO empieza con "$2" (ya es un hash bcrypt)
   * Así evitamos DOBLE HASH si el servicio ya hasheó,
   * y también si el password viene en texto plano desde el panel.
   */
  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password && !this.password.startsWith('$2')) {
      this.password = await bcrypt.hash(this.password, 10);
    }
  }
}