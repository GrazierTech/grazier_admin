import { h } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Button } from '@/components/ui/button'
import { ArrowUpDown, ChevronDown, ChevronsUpDown, EditIcon, TrashIcon } from 'lucide-vue-next'

function generateNestedDivs(level, levelColor, heightClass) {
  if (level && levelColor !== 'noColor') {
    return Array.from({ length: level }, (_, index) =>
      h('div', {
        key: index,
        class: [
          'w-1/12',
          'max-w-[7px]',
          heightClass,
          'ml-1'
        ],
        style: {
          backgroundColor: levelColor || 'transparent'
        }
      })
    );
  } else {
    return [];
  }
}

export const createMemberColumns = (handleEditClick, deleteMember, redirectToMemberDetails, selectedProgramForRank): ColumnDef<Member>[] => [
  // {
  //   accessorKey: 'memberId',
  //   header: () => h('div', { class: 'text-right' }, 'ID'),
  //   cell: ({ row }) => {
  //     const id = row.getValue('memberId')
  //     return h('div', { class: 'text-right font-medium' }, id)
  //   }
  // },
  {
    accessorKey: 'photoUrl',
    header: () => h('div', { class: 'text-left pl-0' }, 'Photo'),
    cell: ({ row }) => {
      const photoUrl = row.getValue('photoUrl') || '../_nuxt/assets/img/blank_dp.png';
      return h('img', {
        src: photoUrl,
        alt: 'Member Photo',
        class: 'h-10 w-10 rounded-full object-cover', // Example styling for the image
      });
    },
  },
  {
    accessorKey: 'firstName',
    header: ({ column }) => {
      return h(Button, {
        variant: 'ghost',
        class: 'justify-start w-full pl-0', // Align the button content to the left
        onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
      }, () => [
        h('div', { class: 'flex items-center justify-start w-full' }, [ // Ensure everything is aligned left
          'Name',
          h(ChevronsUpDown, { class: 'ml-2 h-4 w-4' })
        ])
      ]);
    },
    cell: ({ row }) => {
      const firstName = row.getValue('firstName');
      const lastName = row.original.lastName;
      const gender = row.original.gender;
      const memberId = row.original.memberId; // Get the member ID for routing

      // Apply the border style based on the gender
      const borderColor = gender === 'Male' ? 'border-l-4 border-blue-400' : gender === 'Female' ? 'border-l-4 border-pink-400' : '';

      return h('div', {
        class: `text-left font-medium pl-2 ${borderColor} cursor-pointer`,
        onClick: () => {
          redirectToMemberDetails(memberId);
        }
      }, `${firstName} ${lastName}`);
    },
  },

  // {
  //   accessorKey: 'gender',
  //   header: () => h('div', { class: 'text-left' }, 'Gender'),
  //   cell: ({ row }) => {
  //     const gender = row.getValue('gender')
  //     return h('div', { class: 'text-left font-medium' }, gender)
  //   }
  // },
  // {
  //   accessorKey: 'phoneNumber',
  //   header: () => h('div', { class: 'text-left' }, 'Phone Number'),
  //   cell: ({ row }) => {
  //     const phoneNumber = row.getValue('phoneNumber')
  //     return h('div', { class: 'text-left font-medium' }, phoneNumber)
  //   }
  // },
  // {
  //   accessorKey: 'secondaryPhoneNumber',
  //   header: () => h('div', { class: 'text-left' }, 'Secondary Phone Number'),
  //   cell: ({ row }) => {
  //     const secondaryPhoneNumber = row.getValue('secondaryPhoneNumber')
  //     return h('div', { class: 'text-left font-medium' }, secondaryPhoneNumber)
  //   }
  // },
  {
    accessorKey: 'email',
    header: ({ column }) => {
      return h(Button, {
        variant: 'ghost',
        class: 'justify-start w-full pl-0', // Align the button content to the left with no left padding
        onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
      }, () => [
        h('div', { class: 'flex items-center justify-start w-full' }, [ // Ensure everything is aligned left
          'Contact Info',
          h(ChevronsUpDown, { class: 'ml-2 h-4 w-4' })
        ])
      ]);
    },
    cell: ({ row }) => {
      const email = row.getValue('email');
      const phoneNumber = row.original.phoneNumber;

      return h('div', { class: 'text-left font-medium' }, [
        h('div', { class: 'text-sm' }, email), // Email with base text size
        h('div', { class: 'text-sm text-gray-400 mt-1' }, phoneNumber) // Phone number with smaller text size and a lighter color
      ]);
    }
  },

  // {
  //   accessorKey: 'secondaryEmail',
  //   header: () => h('div', { class: 'text-left' }, 'Secondary Email'),
  //   cell: ({ row }) => {
  //     const secondaryEmail = row.getValue('secondaryEmail')
  //     return h('div', { class: 'text-left font-medium' }, secondaryEmail)
  //   }
  // },
  // {
  //   accessorKey: 'dateOfBirth',
  //   header: () => h('div', { class: 'text-left pl-0' }, 'Age'),
  //   cell: ({ row }) => {
  //     const dobValue = row.getValue('dateOfBirth');
  //     const dateOfBirth = new Date(dobValue);

  //     // Check if the dateOfBirth is a valid date
  //     if (isNaN(dateOfBirth)) {
  //       return h('div', { class: 'text-left font-medium' }, '');
  //     }

  //     const today = new Date();
  //     let age = today.getFullYear() - dateOfBirth.getFullYear();
  //     const monthDifference = today.getMonth() - dateOfBirth.getMonth();

  //     // Adjust age if the current date is before the birthdate this year
  //     if (
  //       monthDifference < 0 ||
  //       (monthDifference === 0 && today.getDate() < dateOfBirth.getDate())
  //     ) {
  //       age--;
  //     }

  //     // If age is still NaN for some reason, return blank
  //     if (isNaN(age)) {
  //       return h('div', { class: 'text-left font-medium' }, '');
  //     }

  //     return h('div', { class: 'text-left font-medium' }, age.toString());
  //   }
  // },
  // {
  //   accessorKey: 'code',
  //   header: () => h('div', { class: 'text-left' }, 'Code'),
  //   cell: ({ row }) => {
  //     const code = row.getValue('code')
  //     return h('div', { class: 'text-left font-medium' }, code)
  //   }
  // },
  // {
  //   accessorKey: 'joinDate',
  //   header: () => h('div', { class: 'text-left' }, 'Join Date'),
  //   cell: ({ row }) => {
  //     const joinDate = new Date(row.getValue('joinDate')).toLocaleDateString()
  //     return h('div', { class: 'text-left font-medium' }, joinDate)
  //   }
  // },
  // {
  //   accessorKey: 'weightClass',
  //   header: () => h('div', { class: 'text-left' }, 'Weight Class'),
  //   cell: ({ row }) => {
  //     const weightClass = row.getValue('weightClass')
  //     return h('div', { class: 'text-left font-medium' }, weightClass)
  //   }
  // },
  // {
  //   accessorKey: 'clothingSize',
  //   header: () => h('div', { class: 'text-left' }, 'Clothing Size'),
  //   cell: ({ row }) => {
  //     const clothingSize = row.getValue('clothingSize')
  //     return h('div', { class: 'text-left font-medium' }, clothingSize)
  //   }
  // },
  // {
  //   accessorKey: 'streetAddress',
  //   header: () => h('div', { class: 'text-left' }, 'Street Address'),
  //   cell: ({ row }) => {
  //     const streetAddress = row.getValue('streetAddress')
  //     return h('div', { class: 'text-left font-medium' }, streetAddress)
  //   }
  // },
  // {
  //   accessorKey: 'city',
  //   header: () => h('div', { class: 'text-left' }, 'City'),
  //   cell: ({ row }) => {
  //     const city = row.getValue('city')
  //     return h('div', { class: 'text-left font-medium' }, city)
  //   }
  // },
  // {
  //   accessorKey: 'postcode',
  //   header: () => h('div', { class: 'text-left' }, 'Post Code'),
  //   cell: ({ row }) => {
  //     const postcode = row.getValue('postcode')
  //     return h('div', { class: 'text-left font-medium' }, postcode)
  //   }
  // },
  // {
  //   accessorKey: 'state',
  //   header: () => h('div', { class: 'text-left' }, 'State'),
  //   cell: ({ row }) => {
  //     const state = row.getValue('state')
  //     return h('div', { class: 'text-left font-medium' }, state)
  //   }
  // },
  // {
  //   accessorKey: 'country',
  //   header: () => h('div', { class: 'text-left' }, 'Country'),
  //   cell: ({ row }) => {
  //     const country = row.getValue('country')
  //     return h('div', { class: 'text-left font-medium' }, country)
  //   }
  // },

  {
    accessorKey: 'memberRanks',
    header: ({ column }) => {
      return h(Button, {
        variant: 'ghost',
        class: 'justify-start w-full pl-0', // Align the button content to the left with no left padding
        onClick: () => column.toggleSorting(column.getIsSorted() === 'asc'),
      }, () => [
        'Rank',
        h(ChevronsUpDown, { class: 'ml-2 h-4 w-4' })
      ]);
    },
    cell: ({ row }) => {
      if (row.getValue('memberRanks').length == 0) {
        //console.log('memberrank is empty')
        return h('div', { class: 'text-left font-medium' }, '');
      } else {
        if (selectedProgramForRank.value == '') {
          //console.log('sleeced prognothing')
          return h('div', { class: 'text-left font-medium' }, '');
        } else {
          const memberRanks = row.getValue('memberRanks');
          const selectedProgramRank = memberRanks.find(rank => rank.programId == selectedProgramForRank.value.programId)
          if (selectedProgramRank == null) {
            return h('div', { class: 'text-left font-medium' }, '');
          } else {
            let secondaryColorPlacement = selectedProgramForRank.value.secondaryColorPlacement
            const rankColor = selectedProgramRank.rank.color || 'transparent';
            const backgroundColor = rankColor === 'noColor' ? 'transparent' : rankColor;

            //console.log('rankColor',row.getValue('firstName'),row.original.lastName,memberRanks)
            const classes = [
              'flex',
              'items-center',
              'w-full',
              'min-h-[20px]',
              'border-black',
              'border-solid',
              'border-2',
              'text-left',
              'font-medium'
            ];
            const styles = {
              backgroundColor: backgroundColor
            };

            const nestedDivs = selectedProgramRank.rank.level && selectedProgramRank.rank.levelColor !== 'noColor'
              ? Array.from({ length: selectedProgramRank.rank.level }, (_, index) =>
                h('div', {
                  key: index,
                  class: [
                    'w-1/12',
                    'max-w-[7px]',
                    'min-h-[20px]',
                    'ml-1'
                  ],
                  style: {
                    backgroundColor:
                      selectedProgramRank.rank.levelColor || 'transparent'
                  }
                })
              )
              : [];

            //console.log('found this rank',selectedProgramRank.rank.levelColor)
            //console.log('found this rank',selectedProgramForRank.value.secondaryColorPlacement)
            if (secondaryColorPlacement == 'none' || secondaryColorPlacement == null) {
              return h('div', { class: classes, style: styles }, nestedDivs);
            }
            else if (secondaryColorPlacement == 'middle') {
              // Top Section
              const topDiv = h('div', {
                class: [
                  'w-full',
                  'h-[7px]',
                  'flex',
                  'border-black',
                  'border-solid',
                  'border-l-2',
                  'border-r-2',
                  'border-t-2'
                ],
                style: {
                  backgroundColor: backgroundColor
                }
              }, generateNestedDivs(selectedProgramRank.rank.level, selectedProgramRank.rank.levelColor, 'h-[6px]'));

              // Middle Section
              const middleBackgroundColor = selectedProgramRank.rank.secondaryColor === 'noColor'
                ? backgroundColor
                : selectedProgramRank.rank.secondaryColor || 'transparent';

              const middleDiv = h('div', {
                class: [
                  'w-full',
                  'h-[7px]',
                  'self-center',
                  'flex',
                  'border-black',
                  'border-solid',
                  'border-l-2',
                  'border-r-2'
                ],
                style: {
                  backgroundColor: middleBackgroundColor
                }
              }, generateNestedDivs(selectedProgramRank.rank.level, selectedProgramRank.rank.levelColor, 'h-[7px]'));

              // Bottom Section
              const bottomDiv = h('div', {
                class: [
                  'w-full',
                  'h-[7px]',
                  'self-center',
                  'flex',
                  'border-black',
                  'border-solid',
                  'border-l-2',
                  'border-r-2',
                  'border-b-2'
                ],
                style: {
                  backgroundColor: backgroundColor
                }
              }, generateNestedDivs(selectedProgramRank.rank.level, selectedProgramRank.rank.levelColor, 'h-[5px]'));

              // Combine Sections
              return h('div', { class: 'w-full self-center' }, [topDiv, middleDiv, bottomDiv]);
            } else if (secondaryColorPlacement == 'bottom') {
              const topDiv = h('div', {
                class: [
                  'w-full',
                  'h-[10px]',
                  'flex',
                  'border-black',
                  'border-solid',
                  'border-l-2',
                  'border-r-2',
                  'border-t-2'
                ],
                style: {
                  backgroundColor: backgroundColor
                }
              }, generateNestedDivs(selectedProgramRank.rank.level, selectedProgramRank.rank.levelColor, 'h-[9px]'));
            
              // Bottom Section
              const bottomBackgroundColor = selectedProgramRank.rank.secondaryColor === 'noColor'
                ? backgroundColor
                : selectedProgramRank.rank.secondaryColor || 'transparent';
            
              const bottomDiv = h('div', {
                class: [
                  'w-full',
                  'h-[10px]',
                  'self-center',
                  'flex',
                  'border-black',
                  'border-solid',
                  'border-l-2',
                  'border-r-2',
                  'border-b-2'
                ],
                style: {
                  backgroundColor: bottomBackgroundColor
                }
              }, generateNestedDivs(selectedProgramRank.rank.level, selectedProgramRank.rank.levelColor, 'h-[8px]'));
            
              // Combine Sections
              return h('div', { class: 'w-full self-center' }, [topDiv, bottomDiv]);
            }

          }

        }
      }
      const email = row.getValue('email');
      return h('div', { class: 'text-left font-medium' }, email);
    }
  },
  // {
  //   accessorKey: 'level',
  //   header: () => h('div', { class: 'text-left pl-0' }, 'Level'),
  //   cell: ({ row }) => {
  //     const level = row.getValue('level')
  //     return h('div', { class: 'text-left font-medium' }, level)
  //   }
  // },
  // {
  //   accessorKey: 'createdAt',
  //   header: () => h('div', { class: 'text-left pl-0' }, 'Created At'),
  //   cell: ({ row }) => {
  //     const createdAt = new Date(row.getValue('createdAt')).toLocaleDateString()
  //     return h('div', { class: 'text-left font-medium' }, createdAt)
  //   }
  // }
  {
    accessorKey: 'actions',
    header: () => h('div', { class: 'text-left' }, 'Actions'),
    cell: ({ row }) => {
      const memberId = row.original.memberId

      return h('div', { class: 'flex space-x-2' }, [
        h(Button, {
          variant: 'primary',
          class: 'p-1',
          onClick: async () => {
            handleEditClick(memberId); // Use the editMember function
          }
        }, () => [
          h(EditIcon, { class: 'h-4 w-4' }), // Edit icon
          ''
        ]),
        h(Button, {
          variant: 'danger',
          class: 'p-1',
          onClick: () => deleteMember(memberId), // Use the deleteMember function
        }, () => [
          h(TrashIcon, { class: 'h-4 w-4' }), // Delete icon
          ''
        ]),
      ]);
    }
  }

]
