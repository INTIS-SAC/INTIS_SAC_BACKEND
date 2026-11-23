import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  BeforeInsert,
} from 'typeorm';
import * as bcrypt from 'bcryptjs';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255, select: false })
  password: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  clientName: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  area: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  cargo: string;

  @Column({
    type: 'enum',
    enum: ['Administrador', 'Técnico', 'Auditor', 'Solicitante'],
    default: 'Solicitante',
  })
  role: string;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @BeforeInsert()
  async hashPassword() {
    this.password = await bcrypt.hash(this.password, 10);
  }
}