export type AppointmentStatus = 'confirmado' | 'atrasado' | 'em_espera' | 'finalizado';

export interface Appointment {
  id_agenda: string;
  profissional_id: string;
  paciente_id: string;
  paciente_nome: string;
  paciente_cpf: string;
  start_time: string; // ISO string
  end_time: string; // ISO string
  status: AppointmentStatus;
  is_emergencia: boolean;
  timestamp_checkin: string | null; // ISO string
  version: number; // For optimistic locking
}

export interface Professional {
  id: string;
  nome: string;
  especialidade: string;
}

export interface Patient {
  id: string;
  nome: string;
  cpf: string;
  telefone: string;
}
