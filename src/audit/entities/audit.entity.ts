import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  // ✅ FIX: nullable → permite userId = null en logs de usuario inexistente
  @Column({ type: 'int', nullable: true })
  userId: number | null;

  @Column({ type: 'text' })
  message: string;

  @Column({
    type: 'enum',
    enum: ['info', 'warning', 'critical'],
    default: 'info',
  })
  severity: 'info' | 'warning' | 'critical';

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  // Relación opcional con User (la FK ya está en la BD con ON DELETE SET NULL)
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId' })
  user: User | null;
}