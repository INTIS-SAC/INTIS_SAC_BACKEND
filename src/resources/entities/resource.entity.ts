import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Client } from '../../clients/entities/client.entity';

@Entity('resources')
export class Resource {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'int' })
  clientId: number;

  @ManyToOne(() => Client)
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column({
    type: 'enum',
    enum: ['Red', 'Sistemas', 'Correo', 'Cámaras', 'Impresoras', 'Carpetas compartidas'],
  })
  type: string;

  @Column({
    type: 'enum',
    enum: ['Alta', 'Media', 'Baja'],
    default: 'Media',
  })
  crit: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;
}