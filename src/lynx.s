.setcpu "65SC02"
.export __BANK0BLOCKSIZE__: absolute = $800
.forceimport __STARTUP__
.export _main
.code
.include "lynx.inc"
angle=$80
score=$81
pos=$82
buttons=$84
page=$85
camx=$86
camy=$87
px=$88
py=$89
frame=$8a
block=$8b
heading=$8c
ptr=$a4
map=$a6
rows=$b0
skip=$a8
lines=$a9
tick=$8d
last=$8e
walk=$8f
face=$90
leap=$91
wet=$92
oldx=$93
oldy=$94
item=$95
cue=$96
beat=$97
song=$98
mid=$99
phase=$9a
pending=$9c
delta=$9d
tmp=$a0
hero=$ab
index=$ad
terrain=$3000
coords=$3400
_main:
 sei
 ldx #$7f
clear: stz $80,x
 dex
 bpl clear
 ldx #31
: lda palette,x
 sta $fda0,x
 dex
 bpl :-
 stz DISPADRL
 jsr initAudio
 lda #<vblank
 sta INTVECTL
 lda #>vblank
 sta INTVECTH
 lda #$9f
 sta TIM2CTLA
 cli
 lda #$b0
 sta page
 lda #80
 sta px
 sta oldx
 lda #68
 sta py
 sta oldy
 jsr race_init
loop:
 lda JOYSTICK
 ora pending
 stz pending
 sta buttons
 stz race_buttons
 bit #$10
 beq :+
 ldx #2
 stx race_buttons
: bit #$20
 beq :+
 ldx #8
 stx race_buttons
: and #$83
 beq :+
 lda #16
 tsb race_buttons
: jsr race_tick
 lda swX
 sta px
 lda swY
 lsr
 sta py
 lda ringX
 sta oldx
 lda ringY
 lsr
 sta oldy
 lda swell
 sta angle
 stz face
 lda race_face
 cmp #3
 beq :+
 lda #1
 bcs @east
 lda #3
@east:
 sta face
: jsr loadview
 jsr draw
: lda tick
 sec
 sbc last
 cmp #4
 bcc :-
 lda tick
 sta last
 lda page
 sta DISPADRH
 eor #$68
 sta page
 inc angle
 lda angle
 cmp #48
 bne :+
 stz angle
: inc frame
 jmp loop
draw:
 stz VIDBASL
 lda page
 sta VIDBASH
 lda oldx
 sec
 sbc #58
 sta scbx
 lda #0
 sbc #0
 sta scbx+1
 lda oldy
 sec
 sbc #29
 sta scby
 stz scby+1
 lda #$02
 sta pens
 lda #$79
 sta pens+1
 stz image
 lda #$80
 sta image+1
 jsr sprite
 lda px
 sec
 sbc #6
 sta scbx
 stz scbx+1
 lda py
 sec
 sbc #14
 clc
 adc leap
 sta scby
 lda frame
 and #4
 beq :+
 inc scby
: lda #$01
 sta pens
 lda #$e9
 ldx leap
 cpx #3
 bcc :+
 lda #$37
: sta pens+1
 lda #<craft
 sta image
 lda #>craft
 sta image+1
 lda frame
 and #4
 ora face
 tax
 lda poseslo,x
 sta ptr
 lda poseshi,x
 sta ptr+1
 ; Clip each group of four pixels independently at the tree line.
 ldx #0
 ldy #0
@copy:
 lda (ptr),y
 sta craft+1,x
 iny
 lda (ptr),y
 sta craft+2,x
 iny
 lda (ptr),y
 sta craft+3,x
 iny
 txa
 clc
 adc #5
 tax
 cpy #54
 bne @copy
 lda leap
 bne :+
 stz craft+70
: jsr sprite
 lda #5
 sta craft+70
 lda leap
 beq @end
 lda #$79
 sta pens+1
 lda #<drop
 sta image
 lda #>drop
 sta image+1
 lda frame
 asl
 and #15
 sta tmp
 lda scby
 sec
 sbc tmp
 sta scby
 inc scbx
 jsr sprite
@end:
 rts
drop: .byte 3,$28,0,3,$8c,0,3,$28,0,0
poseslo:
.repeat 12,I
.byte <(poses+54*I)
.endrepeat
poseshi:
.repeat 12,I
.byte >(poses+54*I)
.endrepeat
scales:
sprite:
 lda #<scb
 sta SCBNEXTL
 lda #>scb
 sta SCBNEXTH
 lda #1
 sta SPRGO
 stz SDONEACK
: stz CPUSLEEP
 lda SPRSYS
 lsr
 bcs :-
 stz SDONEACK
 rts
scb: .byte $45,$90,$20
 .word 0
image: .word craft
scbx: .word 0
scby: .word 0
scbsize: .word 256,256
pens: .byte $01,$df,0,0,0,0,0,0
craft:
.repeat 18
.byte 5,0,0,0,0
.endrepeat
.byte 0
poses: .incbin "craft.bin"
vblank:
 pha
 phx
 lda INTSET
 sta INTRST
 and #4
 beq :+
 inc tick
 jsr music
 lda JOYSTICK
 and #1
 ora pending
 sta pending
: plx
 pla
 rti
.include "music.inc"
loadview:
 lda angle
 asl
 asl
 clc
 adc angle
 adc #16
 sta block
 lda page
 ldx #90
: sta stream+2,x
 .repeat 6
 dex
 .endrepeat
 bpl :-
readblock:
 ldx #$1a
 ldy #$18
 lda block
 sec
 bra @shift
@bit:
 bcc :+
 stx IODAT
 clc
: inx
 stx SYSCTL1
 dex
@shift:
 stx SYSCTL1
 rol
 sty IODAT
 bne @bit
 lda #$1b
 sta IODAT
 inc block
 ldx #0
streamloop:
 .repeat 16,I
 lda RCART0
 .if I=0
stream:
 .endif
 sta $8000+I,x
 .endrepeat
 txa
 clc
 adc #16
 tax
 bne streamloop
 ldx #90
: inc stream+2,x
 .repeat 6
 dex
 .endrepeat
 bpl :-
 lda stream+2
 sec
 sbc page
 cmp #32
 bne @tail
 lda #$80
 ldx #90
: sta stream+2,x
 .repeat 6
 dex
 .endrepeat
 bpl :-
 jmp readblock
@tail:
 lda stream+2
 cmp #$88
 beq :+
 and #7
 beq @next
 ldx #0
 jmp streamloop
@next: jmp readblock
: rts
palette: .incbin "palette.bin"
