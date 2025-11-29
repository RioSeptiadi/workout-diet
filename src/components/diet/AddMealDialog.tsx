'use client';

import { addMealAction } from '@/actions/diet/diet.actions';
import { mealTypeOptions, addMealSchema } from '@/lib/schemas/diet';
import { typedZodResolver } from '@/lib/typed-zod-resolver';
import { ChevronDown, Plus, Trash2, Check } from 'lucide-react';
import { useMemo, useState, useTransition } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';

export type FoodOption = {
  id: number;
  name: string;
  serving: string;
  calories: number;
};

type AddMealFormValues = z.infer<typeof addMealSchema>;

export default function AddMealDialog({ foods }: { foods: FoodOption[] }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const form = useForm<AddMealFormValues>({
    resolver: typedZodResolver(addMealSchema),
    defaultValues: {
      mealType: 'BREAKFAST',
      items: [{ foodId: foods[0]?.id ?? 0, portion: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  const handleSubmit = (values: AddMealFormValues) => {
    startTransition(async () => {
      const result = await addMealAction(values);
      if (result.success) {
        toast.success(result.message);
        form.reset({
          mealType: 'BREAKFAST',
          items: [{ foodId: foods[0]?.id ?? 0, portion: 1 }],
        });
        setOpen(false);
      } else {
        toast.error(result.message);
      }
    });
  };

  const isFoodAvailable = foods.length > 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isFoodAvailable}>
          <Plus className='mr-2 h-4 w-4' />
          Add Meal
        </Button>
      </DialogTrigger>
      <DialogContent className='max-w-2xl'>
        <DialogHeader>
          <DialogTitle>Add Meal</DialogTitle>
          <DialogDescription>
            Log your meal by selecting foods from your library.
          </DialogDescription>
        </DialogHeader>

        {!isFoodAvailable ? (
          <div className='text-sm text-red-500'>
            No foods available. Please add food to your library first.
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className='space-y-6'>
              <FormField
                control={form.control}
                name='mealType'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meal Type</FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <select
                          className='w-full h-11 border rounded-md px-3 pr-10 bg-white appearance-none'
                          {...field}
                        >
                          {mealTypeOptions.map(option => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className='pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400' />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className='space-y-3'>
                <div className='flex items-center justify-between'>
                  <p className='font-semibold'>Foods</p>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => append({ foodId: foods[0].id, portion: 1 })}
                  >
                    <Plus className='mr-1 h-4 w-4' /> Add
                  </Button>
                </div>

                {fields.map((fieldItem, index) => (
                  <div
                    key={fieldItem.id}
                    className='grid grid-cols-1 md:grid-cols-[2fr_0.7fr_auto] gap-3 border rounded-lg p-3 items-start'
                  >
                    <FormField
                      control={form.control}
                      name={`items.${index}.foodId`}
                      render={({ field }) => (
                        <FormItem className='space-y-1'>
                          <FormLabel>Food</FormLabel>
                          <FormControl>
                            <FoodSelect
                              foods={foods}
                              value={field.value}
                              onChange={field.onChange}
                            />
                          </FormControl>
                          <FormMessage className='min-h-[18px]' />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`items.${index}.portion`}
                      render={({ field }) => (
                        <FormItem className='space-y-1'>
                          <FormLabel>Portion</FormLabel>
                          <FormControl>
                            <Input
                              type='number'
                              step='0.25'
                              min='0.25'
                              className='h-11'
                              {...field}
                            />
                          </FormControl>
                          <FormMessage className='min-h-[18px]' />
                        </FormItem>
                      )}
                    />

                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      className='text-red-500 self-start md:self-end md:mt-6'
                      disabled={fields.length === 1}
                      onClick={() => remove(index)}
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                ))}
              </div>

              <Button type='submit' className='w-full' disabled={isPending}>
                {isPending ? 'Saving...' : 'Save Meal'}
              </Button>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}

type FoodSelectProps = {
  foods: FoodOption[];
  value: number;
  onChange: (foodId: number) => void;
};

export function FoodSelect({ foods, value, onChange }: FoodSelectProps) {
  const [open, setOpen] = useState(false);
  const selectedFood = useMemo(
    () => foods.find(food => food.id === value),
    [foods, value]
  );

  const label = selectedFood
    ? `${selectedFood.name} (${selectedFood.calories} kcal)`
    : 'Select food';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type='button'
          className='relative w-full h-11 border rounded-md px-3 pr-10 text-left bg-white flex items-center min-w-0'
        >
          <span className='truncate flex-1 min-w-0' title={label}>
            {label}
          </span>
          <ChevronDown className='h-4 w-4 text-neutral-400 absolute right-3 top-1/2 -translate-y-1/2' />
        </button>
      </PopoverTrigger>
      <PopoverContent className='p-0 w-[320px]'>
        <Command>
          <CommandInput placeholder='Search food...' />
          <CommandList>
            <CommandEmpty>No food found.</CommandEmpty>
            <CommandGroup>
              {foods.map(food => (
                <CommandItem
                  key={food.id}
                  value={`${food.name} ${food.calories}`}
                  onSelect={() => {
                    onChange(food.id);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={`mr-2 h-4 w-4 ${food.id === value ? 'opacity-100' : 'opacity-0'
                      }`}
                  />
                  <div className='flex flex-col text-left'>
                    <span>{food.name}</span>
                    <span className='text-xs text-neutral-500'>
                      {food.calories} kcal • {food.serving}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
