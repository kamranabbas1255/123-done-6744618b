import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Loader2 } from 'lucide-react';

export default function UserSelect({ value, onChange, placeholder = "Select user..." }) {
    const { data: users, isLoading } = useQuery({
        queryKey: ['team-users'],
        queryFn: async () => {
            const response = await base44.functions.invoke('getTeamData');
            return response.data.users || [];
        }
    });

    if (isLoading) {
        return <div className="h-10 w-full border rounded-md flex items-center px-3"><Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading...</div>;
    }

    return (
        <Select value={value || 'unassigned'} onValueChange={(val) => onChange(val === 'unassigned' ? null : val)}>
            <SelectTrigger>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {users?.map(user => (
                    <SelectItem key={user.email} value={user.email}>
                        <div className="flex items-center gap-2">
                            <Avatar className="h-5 w-5">
                                <AvatarFallback className="text-[9px]">{user.full_name?.substring(0,2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <span>{user.full_name}</span>
                        </div>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}