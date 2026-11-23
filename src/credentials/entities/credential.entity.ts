import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Resource } from '../../resources/entities/resource.entity';

@Entity('credentials')
export class Credential {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  resId: number;

  @OneToOne(() => Resource)
  @JoinColumn({ name: 'resId' })
  resource: Resource;

  @Column({ type: 'varchar', length: 80 })
  user: string;

  @Column({ type: 'text' })
  encryptedPass: string;

  @Column({ type: 'int', default: 90 })
  expiryDays: number;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;
}