import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Appointment, Professional } from '../types';
import { toast } from 'sonner';
import { addHours, startOfToday, formatISO, parseISO } from 'date-fns';
import { supabase } from '../lib/supabase';

interface ScheduleContextType {
  appointments: Appointment[];
  professionals: Professional[];
  addAppointment: (appointment: Omit<Appointment, 'id_agenda' | 'version'>) => Promise<boolean>;
  updateAppointmentStatus: (id: string, status: Appointment['status'], version: number) => Promise<boolean>;
  moveAppointment: (id: string, newStartTime: string, newEndTime: string, newProfId: string, version: number) => Promise<boolean>;
  checkIn: (id: string, version: number) => Promise<boolean>;
  addProfessional: (prof: Omit<Professional, 'id'>) => Promise<boolean>;
}

const ScheduleContext = createContext<ScheduleContextType | undefined>(undefined);

const MOCK_PROFESSIONALS: Professional[] = [
  { id: '11111111-1111-1111-1111-111111111111', nome: 'Dr. Silva', especialidade: 'Cardiologia' },
  { id: '22222222-2222-2222-2222-222222222222', nome: 'Dra. Souza', especialidade: 'Pediatria' },
  { id: '33333333-3333-3333-3333-333333333333', nome: 'Dr. Santos', especialidade: 'Clínico Geral' },
];

const today = startOfToday();

const MOCK_APPOINTMENTS: Appointment[] = [
  {
    id_agenda: 'a1',
    profissional_id: '11111111-1111-1111-1111-111111111111',
    paciente_id: 'pac1',
    paciente_nome: 'João Oliveira',
    paciente_cpf: '111.111.111-11',
    start_time: formatISO(addHours(today, 9)),
    end_time: formatISO(addHours(today, 10)),
    status: 'confirmado',
    is_emergencia: false,
    timestamp_checkin: null,
    version: 1,
  },
];

export const ScheduleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appointments, setAppointments] = useState<Appointment[]>(MOCK_APPOINTMENTS);
  const [professionals, setProfessionals] = useState<Professional[]>(MOCK_PROFESSIONALS);
  const [useSupabase, setUseSupabase] = useState(false);

  useEffect(() => {
    const loadSupabaseData = async () => {
      try {
        const { data: profs, error: profError } = await supabase.from('profissionais').select('*');
        if (!profError && profs && profs.length > 0) {
          setProfessionals(profs);
          setUseSupabase(true);
        }

        const { data: appts, error: apptError } = await supabase.from('agendamentos').select('*');
        if (!apptError && appts) {
          setAppointments(appts);
        }
      } catch (e) {
        console.log('Supabase não configurado ou tabelas ausentes. Usando dados locais.');
      }
    };
    loadSupabaseData();
  }, []);

  const checkConcurrency = (id: string, version: number) => {
    const current = appointments.find(a => a.id_agenda === id);
    if (!current) throw new Error('Agendamento não encontrado');
    if (current.version !== version) {
      throw new Error('Erro de concorrência: Este agendamento foi modificado por outro usuário.');
    }
    return current;
  };

  const addAppointment = useCallback(async (newAppt: Omit<Appointment, 'id_agenda' | 'version'>) => {
    const newStart = parseISO(newAppt.start_time);
    const newEnd = parseISO(newAppt.end_time);

    const hasConflict = appointments.some(a => {
      if (a.profissional_id !== newAppt.profissional_id) return false;
      const aStart = parseISO(a.start_time);
      const aEnd = parseISO(a.end_time);
      return (newStart >= aStart && newStart < aEnd) || (newEnd > aStart && newEnd <= aEnd);
    });

    if (hasConflict) {
      toast.error('Conflito de horário: O profissional já possui um agendamento neste horário.');
      return false;
    }

    if (useSupabase) {
      const { data, error } = await supabase.from('agendamentos').insert([{
        ...newAppt,
        version: 1
      }]).select().single();

      if (error) {
        toast.error('Erro ao salvar no banco de dados.');
        return false;
      }
      setAppointments(prev => [...prev, data]);
    } else {
      const appointment: Appointment = {
        ...newAppt,
        id_agenda: Math.random().toString(36).substring(7),
        version: 1,
      };
      setAppointments(prev => [...prev, appointment]);
    }

    toast.success('Agendamento realizado com sucesso!');
    return true;
  }, [appointments, useSupabase]);

  const updateAppointmentStatus = useCallback(async (id: string, status: Appointment['status'], version: number) => {
    try {
      checkConcurrency(id, version);
      
      if (useSupabase) {
        const { data, error } = await supabase
          .from('agendamentos')
          .update({ status, version: version + 1 })
          .eq('id_agenda', id)
          .eq('version', version)
          .select()
          .single();
          
        if (error || !data) throw new Error('Erro de concorrência: Este agendamento foi modificado por outro usuário.');
        setAppointments(prev => prev.map(a => a.id_agenda === id ? data : a));
      } else {
        setAppointments(prev => prev.map(a => a.id_agenda === id ? { ...a, status, version: a.version + 1 } : a));
      }
      toast.success('Status atualizado com sucesso!');
      return true;
    } catch (error: any) {
      toast.error(error.message);
      return false;
    }
  }, [appointments, useSupabase]);

  const moveAppointment = useCallback(async (id: string, newStartTime: string, newEndTime: string, newProfId: string, version: number) => {
    try {
      checkConcurrency(id, version);
      
      const newStart = parseISO(newStartTime);
      const newEnd = parseISO(newEndTime);

      const hasConflict = appointments.some(a => {
        if (a.id_agenda === id || a.profissional_id !== newProfId) return false;
        const aStart = parseISO(a.start_time);
        const aEnd = parseISO(a.end_time);
        return (newStart >= aStart && newStart < aEnd) || (newEnd > aStart && newEnd <= aEnd);
      });

      if (hasConflict) {
        toast.error('Conflito de horário no novo slot.');
        return false;
      }

      if (useSupabase) {
        const { data, error } = await supabase
          .from('agendamentos')
          .update({ 
            start_time: newStartTime, 
            end_time: newEndTime, 
            profissional_id: newProfId,
            version: version + 1 
          })
          .eq('id_agenda', id)
          .eq('version', version)
          .select()
          .single();
          
        if (error || !data) throw new Error('Erro de concorrência ao mover agendamento.');
        setAppointments(prev => prev.map(a => a.id_agenda === id ? data : a));
      } else {
        setAppointments(prev => prev.map(a => 
          a.id_agenda === id ? { ...a, start_time: newStartTime, end_time: newEndTime, profissional_id: newProfId, version: a.version + 1 } : a
        ));
      }
      toast.success('Agendamento movido com sucesso!');
      return true;
    } catch (error: any) {
      toast.error(error.message);
      return false;
    }
  }, [appointments, useSupabase]);

  const addProfessional = useCallback(async (newProf: Omit<Professional, 'id'>) => {
    if (useSupabase) {
      const { data, error } = await supabase.from('profissionais').insert([newProf]).select().single();
      if (error) {
        toast.error('Erro ao cadastrar profissional no banco.');
        return false;
      }
      setProfessionals(prev => [...prev, data]);
    } else {
      const prof: Professional = {
        ...newProf,
        id: Math.random().toString(36).substring(7),
      };
      setProfessionals(prev => [...prev, prof]);
    }
    toast.success('Profissional cadastrado com sucesso!');
    return true;
  }, [useSupabase]);

  const checkIn = useCallback(async (id: string, version: number) => {
    try {
      checkConcurrency(id, version);
      const timestamp_checkin = new Date().toISOString();
      
      if (useSupabase) {
        const { data, error } = await supabase
          .from('agendamentos')
          .update({ status: 'em_espera', timestamp_checkin, version: version + 1 })
          .eq('id_agenda', id)
          .eq('version', version)
          .select()
          .single();
          
        if (error || !data) throw new Error('Erro de concorrência ao fazer check-in.');
        setAppointments(prev => prev.map(a => a.id_agenda === id ? data : a));
      } else {
        setAppointments(prev => prev.map(a => 
          a.id_agenda === id ? { ...a, status: 'em_espera', timestamp_checkin, version: a.version + 1 } : a
        ));
      }
      toast.success('Check-in realizado com sucesso!');
      return true;
    } catch (error: any) {
      toast.error(error.message);
      return false;
    }
  }, [appointments, useSupabase]);

  return (
    <ScheduleContext.Provider value={{ appointments, professionals, addAppointment, updateAppointmentStatus, moveAppointment, checkIn, addProfessional }}>
      {children}
    </ScheduleContext.Provider>
  );
};

export const useSchedule = () => {
  const context = useContext(ScheduleContext);
  if (context === undefined) {
    throw new Error('useSchedule must be used within a ScheduleProvider');
  }
  return context;
};
