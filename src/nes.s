.segment "FIXED"
px=0
py=1
clock=2
pad=3
direction=4
dive=5
age=6
rx=7
ry=8
ptr=9
count=11
base=12
xpos=13
ypos=14
wave=15
flight=16
flipped=17
row=18
temp=19
old=20
tone=21
screen=25
stroke=26
wakeX=27
wakeY=28
trail=29
trailX=30
trailY=31
echo=32
echoX=33
echoY=34
sink=38
bodyBank=39
bodyPage=40
palette:
.byte $11,$21,$31,$30, $11,$21,$3c,$30, $11,$0b,$21,$2a, $11,$21,$16,$30
.byte $11,$0f,$16,$30, $11,$0f,$28,$30, $11,$11,$31,$30, $11,$01,$11,$31
reset:
 sei
 cld
 ldx #255
 txs
 inx
 stx $2000
 stx $2001
 stx $4010
 lda #$40
 sta $4017
 jsr wait
 jsr wait
 lda #3
 sta $5100
 sta $5101
 lda #$be
 sta $5116
 lda #$bf
 sta $5117
 lda #1
 sta $5104
 lda #0
 sta $5105
 lda #2
 sta $5102
 lda #1
 sta $5103
 lda #0
 sta $5113
 sta $2000
 lda #$3f
 sta $2006
 stx $2006
: lda palette,x
 sta $2007
 inx
 cpx #32
 bne :-
 lda #$20
 sta $2006
 lda #0
 sta $2006
 ldx #4
: sta $2007
 clc
 adc #1
 bne :-
 dex
 bne :-
 lda #$55
 sta $5105
 lda #$20
 sta $2006
 lda #0
 sta $2006
 ldx #4
: sta $2007
 clc
 adc #1
 bne :-
 dex
 bne :-
 lda #$0d
 sta $4015
 lda #0
 tax
: sta 0,x
 inx
 bne :-
 jsr init
 lda #0
 sta $5120
 lda #1
 sta $5121
 lda #2
 sta $5122
 lda #3
 sta $5123
 lda #0
 sta $2005
 sta $2005
 lda #$1e
 sta $2001
loop:
 lda #1
 sta $4016
 lsr
 sta $4016
 ldx #8
: lda $4016
 lsr
 rol pad
 dex
 bne :-
 lda pad
 and #3
 tax
 lda dirs,x
 sta buttons
 lda pad
 and #$c8
 beq :+
 lda buttons
 ora #16
 sta buttons
: lda hits
 pha
 jsr tick
 pla
 cmp hits
 beq :+
 lda #$82
 sta $4000
 lda #$97
 sta $4002
 lda #$18
 sta $4003
: jsr sound
 lda #255
 .repeat 64,j
 sta $200+4*j
 .endrepeat
 ldx swX
 lda scale,x
 sec
 sbc #12
 sta xpos
 lda frame
 and #7
 asl
 asl
 sta base
 asl
 clc
 adc base
 sta base
 .repeat 12,j
 lda xpos
 clc
 adc #(j .mod 3)*8
 sta $203+j*4
 lda swY
 clc
 adc #16+(j/3)*8
 sta $200+j*4
 lda base
 clc
 adc #j
 sta $201+j*4
 lda deep
 lsr
 lsr
 lsr
 lsr
 sta $202+j*4
 .endrepeat
 lda result
 bne score
 ldx ringX
 lda scale,x
 sec
 sbc #8
 sta xpos
 lda ringY
 asl
 sec
 sbc #87
 sta ypos
 lda swell
 and #1
 asl
 asl
 asl
 ora #128
 sta base
 ldx #48
 jsr pole
 lda xpos
 clc
 adc swell
 adc swell
 adc #26
 sta xpos
 jsr pole
 jsr spray
score:
 ldx hits
 lda tens,x
 sta $271
 lda units,x
 sta $275
 lda #209
 sta $279
 lda #192
 sta $27d
 lda #201
 sta $281
 lda result
 beq :+
 ldx #0
 lda hits
 cmp #9
 bcs @won
 ldx #5
@won:
 .repeat 5,j
 lda verdict+j,x
 sta $271+4*j
 .endrepeat
: .repeat 5,j
 lda #12
 sta $270+4*j
 lda #0
 sta $272+4*j
 lda #12+8*j
 sta $273+4*j
 .endrepeat
 jsr wait
 lda #0
 sta $2003
 lda #2
 sta $4014
 ldx wave
 lda #0
 sta $5130
 lda swell
 lsr
 clc
 adc #4
 sta $5122
 lda pages,x
 sta $5130
 lda wave
 lsr
 lsr
 lsr
 ora #128
 sta $5114
 lda wave
 and #7
 asl
 asl
 ora #128
 sta ptr+1
 lda #0
 sta ptr
 ldy #0
 .repeat 4,j
: lda (ptr),y
 sta $5c00+j*256,y
 iny
 .if j=3
 cpy #192
 .endif
 bne :-
 inc ptr+1
 .endrepeat
 inc clock
 lda clock
 and #1
 bne :+
 inc wave
 lda wave
 cmp #48
 bcc :+
 lda #0
 sta wave
: jmp loop
spray:
 ldx gate
 cpx #11
 bcs @foam
 lda course+1,x
 tax
 lda scale,x
 lsr
 clc
 adc #49
 sta $287
 adc #22
 sta $28b
 lda swell
 clc
 adc #64
 sta $284
 sta $288
 lda #214
 sta $285
 sta $289
 lda #1
 sta $286
 sta $28a
@foam:
 lda power
 beq @end
 ldx swX
 lda scale,x
 sec
 sbc #16
 sta $28f
 clc
 adc #24
 sta $293
 lda swY
 clc
 adc #42
 sta $28c
 sta $290
 lda clock
 lsr
 and #7
 clc
 adc #215
 sta $28d
 sta $291
 lda #$42
 sta $28e
 lda #2
 sta $292
@end:
 rts
pole:
 cpx #48
 bne :+
 lda xpos
 sec
 sbc #13
 sbc swell
 sta xpos
: ldy #0
@next:
 tya
 and #1
 asl
 asl
 asl
 clc
 adc xpos
 sta $203,x
 tya
 and #6
 asl
 asl
 clc
 adc ypos
 sta $200,x
 tya
 clc
 adc base
 sta $201,x
 lda #1
 sta $202,x
 inx
 inx
 inx
 inx
 iny
 cpy #8
 bne @next
 rts
dirs:.byte 0,2,8,0
tens:.byte 192,192,192,192,192,192,192,192,192,192,193,193,193
units:.byte 192,193,194,195,196,197,198,199,200,201,192,193,194
verdict:.byte 202,203,204,255,255,205,206,207,208,255
wait:
 bit $2002
 bpl wait
 rts
sound:
 lda clock
 and #15
 bne @done
 inc tone
 lda tone
 and #31
 tax
 lda notes,x
 beq @done
 sta $400a
 lda #$a5
 sta $4008
 lda #$19
 sta $400b
@done: rts
notes: .byte 169,0,126,0,84,0,95,106,126,0,0,142,169,0,0,0
.byte 190,0,142,0,106,0,126,142,169,0,0,190,213,0,0,0
.segment "VECTORS"
.word reset,reset,reset
