import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { 
  Volume2, 
  VolumeX, 
  CloudRain, 
  Wind, 
  Waves, 
  Coffee, 
  TreePine, 
  Flame,
  Bird,
  Clock,
  Music2,
  Check
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { queryKeys } from '@/components/lib/queries';
import { STALE_TIMES } from '@/components/lib/constants';

// Free ambient sound URLs (using freesound.org CDN or similar free sources)
const AMBIENT_SOUNDS = [
  { 
    id: 'rain', 
    name: 'Rain', 
    icon: CloudRain, 
    color: 'text-blue-500',
    url: 'https://cdn.freesound.org/previews/531/531947_5765406-lq.mp3'
  },
  { 
    id: 'wind', 
    name: 'Wind', 
    icon: Wind, 
    color: 'text-slate-500',
    url: 'https://cdn.freesound.org/previews/244/244944_4486188-lq.mp3'
  },
  { 
    id: 'waves', 
    name: 'Ocean', 
    icon: Waves, 
    color: 'text-cyan-500',
    url: 'https://cdn.freesound.org/previews/527/527409_2599954-lq.mp3'
  },
  { 
    id: 'cafe', 
    name: 'Café', 
    icon: Coffee, 
    color: 'text-amber-600',
    url: 'https://cdn.freesound.org/previews/467/467757_5765406-lq.mp3'
  },
  { 
    id: 'forest', 
    name: 'Forest', 
    icon: TreePine, 
    color: 'text-green-600',
    url: 'https://cdn.freesound.org/previews/405/405522_3765821-lq.mp3'
  },
  { 
    id: 'fire', 
    name: 'Fireplace', 
    icon: Flame, 
    color: 'text-orange-500',
    url: 'https://cdn.freesound.org/previews/499/499554_4406286-lq.mp3'
  },
  { 
    id: 'birds', 
    name: 'Birds', 
    icon: Bird, 
    color: 'text-yellow-600',
    url: 'https://cdn.freesound.org/previews/531/531953_5765406-lq.mp3'
  },
  { 
    id: 'clock', 
    name: 'Clock', 
    icon: Clock, 
    color: 'text-slate-600',
    url: 'https://cdn.freesound.org/previews/254/254316_4062622-lq.mp3'
  },
];

export default function AmbientSoundMixer({ isSprintActive = false, compact = false }) {
  const queryClient = useQueryClient();
  const [activeSounds, setActiveSounds] = useState({});
  const [masterVolume, setMasterVolume] = useState(50);
  const [isMuted, setIsMuted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const audioRefs = useRef({});

  // Fetch user preferences
  const { data: preferences } = useQuery({
    queryKey: queryKeys.music.preferences,
    queryFn: async () => {
      const user = await base44.auth.me();
      const prefs = await base44.entities.UserMusicPreference.filter({ created_by: user.email });
      return prefs[0] || null;
    },
    staleTime: STALE_TIMES.MUSIC_PREFS,
  });

  // Save preferences mutation
  const savePrefsMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      const existing = await base44.entities.UserMusicPreference.filter({ created_by: user.email });
      if (existing[0]) {
        return base44.entities.UserMusicPreference.update(existing[0].id, data);
      }
      return base44.entities.UserMusicPreference.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.music.preferences });
      toast.success('Sound preferences saved');
    }
  });

  // Load preferences on mount
  useEffect(() => {
    if (preferences?.custom_mix) {
      try {
        const mix = JSON.parse(preferences.custom_mix);
        setActiveSounds(mix);
        setMasterVolume(preferences.default_volume || 50);
      } catch (e) {
        console.error('Failed to parse custom mix', e);
      }
    }
  }, [preferences]);

  // Memoize playSound to use in useEffect
  const playSound = useCallback((id) => {
    const audio = audioRefs.current[id];
    if (audio && audio.paused) {
      audio.play().catch(e => console.log('Autoplay prevented:', e));
    }
  }, []);

  // Auto-play when sprint starts
  useEffect(() => {
    if (isSprintActive && preferences?.auto_play_on_sprint && Object.keys(activeSounds).length > 0) {
      Object.keys(activeSounds).forEach(id => {
        if (activeSounds[id] > 0) {
          playSound(id);
        }
      });
    }
  }, [isSprintActive, preferences?.auto_play_on_sprint, activeSounds, playSound]);

  // Initialize audio elements
  useEffect(() => {
    AMBIENT_SOUNDS.forEach(sound => {
      if (!audioRefs.current[sound.id]) {
        const audio = new Audio(sound.url);
        audio.loop = true;
        audio.preload = 'none';
        audioRefs.current[sound.id] = audio;
      }
    });

    return () => {
      Object.values(audioRefs.current).forEach(audio => {
        audio.pause();
        audio.src = '';
      });
    };
  }, []);

  // Update volumes when changed
  useEffect(() => {
    Object.entries(activeSounds).forEach(([id, volume]) => {
      const audio = audioRefs.current[id];
      if (audio) {
        const effectiveVolume = isMuted ? 0 : (volume / 100) * (masterVolume / 100);
        audio.volume = effectiveVolume;
      }
    });
  }, [activeSounds, masterVolume, isMuted]);

  const stopSound = (id) => {
    const audio = audioRefs.current[id];
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
  };

  const toggleSound = (id) => {
    setActiveSounds(prev => {
      const newSounds = { ...prev };
      if (newSounds[id] > 0) {
        stopSound(id);
        delete newSounds[id];
      } else {
        newSounds[id] = 70;
        playSound(id);
      }
      return newSounds;
    });
  };

  const setSoundVolume = (id, volume) => {
    setActiveSounds(prev => ({
      ...prev,
      [id]: volume
    }));
    if (volume > 0) {
      playSound(id);
    } else {
      stopSound(id);
    }
  };

  const saveCurrentMix = () => {
    savePrefsMutation.mutate({
      custom_mix: JSON.stringify(activeSounds),
      default_volume: masterVolume,
      preferred_sounds: Object.keys(activeSounds),
      auto_play_on_sprint: preferences?.auto_play_on_sprint ?? true
    });
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    Object.values(audioRefs.current).forEach(audio => {
      audio.volume = isMuted ? (masterVolume / 100) : 0;
    });
  };

  const activeCount = Object.keys(activeSounds).filter(id => activeSounds[id] > 0).length;

  if (compact) {
    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button 
            variant="ghost" 
            size="sm" 
            className={cn(
              "h-8 gap-1.5",
              activeCount > 0 && "text-violet-600 dark:text-violet-400"
            )}
          >
            <Music2 className="w-4 h-4" />
            {activeCount > 0 && (
              <span className="text-xs">{activeCount}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="end">
          <MixerContent 
            activeSounds={activeSounds}
            masterVolume={masterVolume}
            isMuted={isMuted}
            onToggleSound={toggleSound}
            onSetVolume={setSoundVolume}
            onSetMasterVolume={setMasterVolume}
            onToggleMute={toggleMute}
            onSave={saveCurrentMix}
            isSaving={savePrefsMutation.isPending}
          />
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className="bg-card border border-border/50 rounded-lg overflow-hidden">
      <MixerContent 
        activeSounds={activeSounds}
        masterVolume={masterVolume}
        isMuted={isMuted}
        onToggleSound={toggleSound}
        onSetVolume={setSoundVolume}
        onSetMasterVolume={setMasterVolume}
        onToggleMute={toggleMute}
        onSave={saveCurrentMix}
        isSaving={savePrefsMutation.isPending}
      />
    </div>
  );
}

function MixerContent({ 
  activeSounds, 
  masterVolume, 
  isMuted, 
  onToggleSound, 
  onSetVolume, 
  onSetMasterVolume, 
  onToggleMute,
  onSave,
  isSaving
}) {
  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Music2 className="w-4 h-4 text-violet-500" />
          <span className="text-sm font-medium">Focus Sounds</span>
        </div>
        <div className="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 w-7 p-0"
            onClick={onToggleMute}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-muted-foreground" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Master Volume */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground w-12">Master</span>
        <Slider
          value={[masterVolume]}
          onValueChange={([v]) => onSetMasterVolume(v)}
          max={100}
          step={1}
          className="flex-1"
        />
        <span className="text-xs text-muted-foreground w-8 text-right">{masterVolume}%</span>
      </div>

      {/* Sound Grid */}
      <div className="grid grid-cols-4 gap-2">
        {AMBIENT_SOUNDS.map(sound => {
          const Icon = sound.icon;
          const isActive = activeSounds[sound.id] > 0;
          
          return (
            <button
              key={sound.id}
              onClick={() => onToggleSound(sound.id)}
              className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-lg transition-all",
                isActive 
                  ? "bg-violet-100 dark:bg-violet-900/30 ring-1 ring-violet-500/50" 
                  : "bg-muted/50 hover:bg-muted"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive ? sound.color : "text-muted-foreground")} />
              <span className={cn(
                "text-[10px]",
                isActive ? "text-foreground font-medium" : "text-muted-foreground"
              )}>
                {sound.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Individual Volume Controls */}
      {Object.keys(activeSounds).length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border/50">
          <span className="text-xs text-muted-foreground">Active Sounds</span>
          {AMBIENT_SOUNDS.filter(s => activeSounds[s.id] > 0).map(sound => {
            const Icon = sound.icon;
            return (
              <div key={sound.id} className="flex items-center gap-2">
                <Icon className={cn("w-3.5 h-3.5", sound.color)} />
                <span className="text-xs w-16 truncate">{sound.name}</span>
                <Slider
                  value={[activeSounds[sound.id]]}
                  onValueChange={([v]) => onSetVolume(sound.id, v)}
                  max={100}
                  step={1}
                  className="flex-1"
                />
                <span className="text-[10px] text-muted-foreground w-6 text-right">
                  {activeSounds[sound.id]}%
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Save Button */}
      <Button 
        size="sm" 
        className="w-full h-8 text-xs gap-1.5"
        onClick={onSave}
        disabled={isSaving}
      >
        <Check className="w-3.5 h-3.5" />
        Save as My Default Mix
      </Button>
    </div>
  );
}